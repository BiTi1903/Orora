// Việc chạy định kỳ (cron): nhắc thanh toán, nhắc giỏ bỏ dở, mời đánh giá, tự hủy đơn quá hạn.
import { dispatchZalo } from "./zalo-orders.js";
import { deliverStatusMail, sendCartReminderMail, sendPaymentReminderMail, sendReviewInviteMail, validOrderEmail } from "./order-mail.js";
import { reviewInviteSettings } from "./reviews.js";
import { cartReminderSettings, HOUR } from "./cart-reminders.js";
import { subscriberId } from "./newsletter-content.js";
import { cancelPayosPaymentLink, getPayosPaymentStatus, payosConfigured } from "./payos.js";
import { millis } from "./values.js";
import { applyOrderTransition } from "./order-shared.js";

export const cronAuthorized = (req, env) => Boolean(env.CRON_SECRET) && req.headers.authorization === "Bearer " + env.CRON_SECRET;
// Page by timestamp and document ID (snapshot cursor). Limit eligible work, never
// the number of unrelated rows ahead of it. One range field needs no composite index.
function dueBatch(collection, field, from, until, eligible) {
  const query = collection.where(field, ">=", new Date(from))
    .where(field, "<=", new Date(until)).orderBy(field, "asc");
  return matchingBatch(query, eligible, 20);
}

async function matchingBatch(source, eligible, limit) {
  const batch = [];
  const query = source.limit(100);
  let cursor;
  while (batch.length < limit) {
    const { docs } = await (cursor ? query.startAfter(cursor) : query).get();
    for (const doc of docs) {
      if (eligible(doc.data())) batch.push(doc);
      if (batch.length === limit) break;
    }
    if (docs.length < 100) break;
    cursor = docs.at(-1);
  }
  return batch;
}

export async function runPaymentReminders({ db, sendMail, env, now }) {
  const clockMs = now();
  const cutoff = clockMs - 24 * HOUR;
  const due = await dueBatch(db.collection("orders"), "paymentReminderDueAt", cutoff, clockMs, d =>
    d.paymentMethod === "bank_transfer" && d.paymentStatus !== "paid" && d.status !== "cancelled" &&
    !d.paymentReminderSentAt && millis(d.createdAt) >= cutoff && validOrderEmail(d.customer?.email));
  let sent = 0;
  for (const doc of due) {
    try {
      const outcome = await sendPaymentReminderMail({ db, orderId: doc.id, sendMail, env });
      if (outcome?.state === "accepted") sent += 1;
    } catch {
      console.error("Unpaid payment reminder failed for order", doc.id);
    }
  }
  return { ok: true, checked: due.length, sent };
}
export async function runCartReminders({ db, sendMail, env, now }) {
  const settings = cartReminderSettings((await db.collection("settings").doc("home").get()).data());
  if (!settings.enabled) return { ok: true, disabled: true, checked: 0, sent: 0 };
  const clockMs = now();
  const dueBefore = clockMs - settings.delayHours * HOUR;
  // Allow at least one full day to catch up even with the maximum 72-hour delay.
  const from = Math.min(clockMs - 48 * HOUR, dueBefore - 24 * HOUR);
  const candidates = await dueBatch(db.collection("checkoutDrafts"), "updatedAt", from, dueBefore, d =>
    !d.reminder?.sentAt && !d.reminder?.skipped && !d.convertedAt && validOrderEmail(d.email));
  let sent = 0, skipped = 0;
  for (const doc of candidates) {
    const draft = doc.data();
    try {
      // Khách đã đặt (cùng phiên hoặc cùng email sau khi bắt đầu) hoặc đã hủy nhận tin → không nhắc.
      const [order, recent, subscriber] = await Promise.all([
        db.collection("orders").doc(doc.id).get(),
        matchingBatch(db.collection("orders").where("customer.email", "==", draft.email).select("createdAt"),
          item => millis(item.createdAt) >= millis(draft.createdAt) - HOUR, 1),
        db.collection("newsletterSubscribers").doc(subscriberId(draft.email)).get(),
      ]);
      const ordered = order.exists || recent.length > 0;
      if (ordered || subscriber.data()?.status === "unsubscribed") {
        await doc.ref.set({ convertedAt: ordered ? new Date(clockMs) : null, reminder: { skipped: ordered ? "ordered" : "unsubscribed", at: new Date(clockMs) } }, { merge: true });
        skipped += 1;
        continue;
      }
      const outcome = await sendCartReminderMail({ db, draftId: doc.id, sendMail, env });
      if (outcome?.state === "accepted") sent += 1;
    } catch {
      console.error("Cart reminder failed for draft", doc.id);
    }
  }
  return { ok: true, checked: candidates.length, sent, skipped };
}
export async function runReviewInvites({ db, sendMail, env, now }) {
  const settings = reviewInviteSettings((await db.collection("settings").doc("home").get()).data());
  if (!settings.enabled) return { ok: true, disabled: true, checked: 0, sent: 0 };
  const clockMs = now();
  const dueBefore = clockMs - settings.delayDays * 86400000;
  // Chỉ đơn hoàn tất trong 45 ngày gần đây (và có completedAt — tức hoàn tất sau khi có tính năng này).
  const due = await dueBatch(db.collection("orders"), "completedAt", dueBefore - 45 * 86400000, dueBefore, d =>
    d.status === "completed" && !d.reviewInvite?.sentAt && validOrderEmail(d.customer?.email));
  let sent = 0;
  for (const doc of due) {
    try {
      const outcome = await sendReviewInviteMail({ db, orderId: doc.id, sendMail, env });
      if (outcome?.state === "accepted") sent += 1;
    } catch {
      console.error("Review invite failed for order", doc.id);
    }
  }
  return { ok: true, checked: due.length, sent };
}

// Đơn chuyển khoản chưa thanh toán: khách tự hủy (từ màn hình thanh toán) hoặc tự hủy khi quá hạn.
// Đơn PayOS luôn hỏi PayOS trước: đã có tiền thì giữ đơn; không hỏi được thì KHÔNG hủy. Hủy link PayOS trước
// khi hủy đơn để khách không thể trả tiền cho đơn đã hủy. Hủy đơn sẽ trả hàng giữ chỗ về kho.
function unpaidOrderSettings(home = {}) {
  const raw = home?.productDetailStyles?.purchaseOptions || {};
  const minutes = Number(raw.unpaidCancelMinutes);
  return { autoCancel: raw.unpaidAutoCancel !== false, minutes: Number.isInteger(minutes) && minutes >= 15 && minutes <= 1440 ? minutes : 60 };
}
const CUSTOMER_ACTOR = { uid: "customer", name: "Khách hàng (tự hủy)", email: "" };
const SYSTEM_ACTOR = { uid: "automatic", name: "Tự động (quá hạn thanh toán)", email: "" };
export async function cancelUnpaidOrder({ db, orderId, env, now, fetchImpl, sendMail, reason }) {
  const ref = db.collection("orders").doc(orderId);
  const snap = await ref.get();
  if (!snap.exists) return { state: "missing" };
  const order = snap.data();
  if (order.status === "cancelled") return { state: "cancelled", already: true };
  if (order.paymentMethod !== "bank_transfer" || order.paymentStatus === "paid" || order.status !== "new") return { state: "kept", paymentStatus: order.paymentStatus || "unpaid", status: order.status };
  if (order.payos?.orderCode && payosConfigured(env)) {
    const info = await getPayosPaymentStatus({ orderCode: order.payos.orderCode, env, fetchImpl });
    if (["PAID", "PROCESSING", "UNDERPAID"].includes(info.status) || info.amountPaid > 0) return { state: "paid" };
    if (!["CANCELLED", "EXPIRED"].includes(info.status)) await cancelPayosPaymentLink({ orderCode: order.payos.orderCode, reason: reason === "timeout" ? "Qua han thanh toan" : "Khach huy don", env, fetchImpl });
  }
  const at = new Date(now());
  const outcome = await db.runTransaction(async (tx) => {
    const current = (await tx.get(ref)).data();
    if (!current || current.status !== "new" || current.paymentStatus === "paid") return null;
    await applyOrderTransition(tx, db, ref, current, { status: "cancelled", updatedAt: at, cancelReason: reason === "timeout" ? "payment_timeout" : "customer_cancelled", ...(current.payos ? { payos: { ...current.payos, linkCancelledAt: at } } : {}) }, reason === "timeout" ? SYSTEM_ACTOR : CUSTOMER_ACTOR, env, {
      activity: { details: reason === "timeout" ? "Tự hủy vì quá hạn thanh toán; hàng giữ chỗ đã trả về kho." : "Khách hủy đơn ở màn hình thanh toán; hàng giữ chỗ đã trả về kho." },
    });
    const notify = reason === "timeout" && validOrderEmail(current.customer?.email);
    if (notify) tx.set(ref.collection("mailEvents").doc("status-cancelled"), { type: "orderStatus", orderStatus: "cancelled", recipient: current.customer.email, manual: false, state: "queued", createdAt: at, updatedAt: at });
    return { notify };
  });
  if (!outcome) return { state: "kept" };
  if (outcome.notify && sendMail) {
    try { await deliverStatusMail({ db, orderRef: ref, status: "cancelled", sendMail, env }); } catch { console.error("Unpaid cancel mail failed for order", orderId); }
  }
  return { state: "cancelled" };
}
export async function runUnpaidAutoCancel({ db, sendMail, env, now, fetchImpl }) {
  if (!payosConfigured(env)) return { ok: true, skipped: "payos_not_configured", cancelled: 0 };
  const settings = unpaidOrderSettings((await db.collection("settings").doc("home").get()).data());
  if (!settings.autoCancel) return { ok: true, disabled: true, cancelled: 0 };
  const clockMs = now();
  // Query only open transfers, so even a busy COD day adds no reads here.
  const pending = db.collection("orders").where("unpaidAutoCancel", "==", true)
    .where("status", "==", "new").where("paymentMethod", "==", "bank_transfer");
  const due = await matchingBatch(pending, d => d.paymentStatus !== "paid" && d.payos?.orderCode &&
    millis(d.createdAt) >= clockMs - 72 * HOUR && millis(d.createdAt) <= clockMs - settings.minutes * 60000, 10);
  let cancelled = 0, kept = 0;
  for (const doc of due) {
    try {
      const result = await cancelUnpaidOrder({ db, orderId: doc.id, env, now, fetchImpl, sendMail, reason: "timeout" });
      if (result.state === "cancelled") cancelled += 1; else kept += 1;
    } catch {
      console.error("Unpaid auto-cancel failed for order", doc.id);
    }
  }
  return { ok: true, checked: due.length, cancelled, kept };
}

// Một lượt xử lý mọi việc đến hạn. Gọi từ: lịch GitHub, dịch vụ hẹn giờ ngoài (cron-job.org) và lượt truy cập web.
// Khóa trong Firestore: tối đa 1 lượt mỗi phút dù nhiều nơi cùng gọi; mời đánh giá tối đa 1 lần mỗi giờ.
export async function runDueJobs({ db, sendMail, env, now, fetchImpl }) {
  const lock = db.collection("jobLocks").doc("due");
  const clockMs = now();
  const previous = await db.runTransaction(async (tx) => {
    const state = (await tx.get(lock)).data() || {};
    if (millis(state.at) > clockMs - 60000) return null;
    const reviewsDue = millis(state.reviewsAt) <= clockMs - HOUR;
    tx.set(lock, { at: new Date(clockMs), ...(reviewsDue ? { reviewsAt: new Date(clockMs) } : {}) }, { merge: true });
    return { reviewsDue };
  });
  if (!previous) return { ok: true, skipped: "recent" };
  const results = {};
  const step = async (name, task) => { try { results[name] = await task(); } catch { results[name] = { ok: false }; console.error("Due job failed:", name); } };
  await step("zalo", () => dispatchZalo({ db, env, fetchImpl }));
  await step("paymentReminders", () => runPaymentReminders({ db, sendMail, env, now }));
  await step("unpaidCancel", () => runUnpaidAutoCancel({ db, sendMail, env, now, fetchImpl }));
  await step("cartReminders", () => runCartReminders({ db, sendMail, env, now }));
  if (previous.reviewsDue) await step("reviewInvites", () => runReviewInvites({ db, sendMail, env, now }));
  return { ok: true, ...results };
}
