import { queueZaloEvents, dispatchZalo, setupTransferRequest } from "./zalo-orders.js";
import {promotionCode,promotionRule,promotionDiscount} from "./promotions.js";
import { checkReview, reviewPage, reviewCollection } from "./mail-review.js";
import {validOrderPhone} from "../src/lib/order-phone.js";
import { MAX_ORDER_QUANTITY, productVolumeOptions, selectedVolumeOption, validateVolumeOptions, volumePriceText } from "../src/lib/product-options.js";
import { recordOrderActivity } from "./order-activity.js";
import { resolveDeliveryAddress } from "./addresses.js";
import { shippingFeeFor } from "../src/lib/shipping.js";
import { allocateOrderCode } from "./order-code.js";
import { inventoryDocId, prepareOrderInventoryReservation, settleOrderInventory } from "./inventory.js";
import { syncOutlookStatus, syncOutlookBatch, OUTLOOK_ERROR_MESSAGES } from "./outlook-status.js";
import { effectiveMailState } from "../src/lib/mail-state.js";
import { templateIdentity } from "./template-snapshot.js";
import { mailActor, resolveMailActors } from "./mail-actor.js";
import { deliverStatusMail, sendCartReminderMail, sendOrderConfirmation, sendPaymentConfirmedMail, sendPaymentReminderMail, sendReviewInviteMail, validOrderEmail } from "./order-mail.js";
import { REVIEW_STATUSES, reviewInviteSettings } from "./reviews.js";
import { cartReminderSettings, cleanDraftItems, subscriberId, HOUR } from "./cart-reminders.js";
import { createHash } from "node:crypto";
import { parseVndPrice, sameVndPrice, availablePaymentMethods, PAYMENT_LABELS } from "../src/lib/commerce.js";
import { requireAdmin, resolveAdminPermissions } from "./admin-auth.js";
import { REFUND_METHODS } from "../src/lib/order-summary.js";
import { evaluateRateLimit, rateLimitDocRef, rateLimitSalt, reserveRequestBudget } from "./request-limits.js";
import { normalizeTrackingPhone } from "../src/lib/order-tracking.js";
import { allocatePayosOrderCode, cancelPayosPaymentLink, confirmPayosWebhook, createPayosPaymentLink, getPayosPaymentStatus, payosConfigured, verifyPayosSignature } from "./payos.js";
import { analyticsDay } from "../src/lib/analytics.js";
import { normalizeOrderMailRules, shouldSendOrderMail } from "../src/lib/order-mail-rules.js";

const uuid = (value) => typeof value === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
const hash = (value) => createHash("sha256").update(value).digest("hex");
const millis = (value) => value?.toMillis?.() ?? (value ? new Date(value).getTime() : 0);
async function loadOrderMailRules(db) {
  try {
    const snap = await db.collection("newsletterSettings").doc("orderMailRules").get();
    return normalizeOrderMailRules(snap?.exists ? snap.data() : {});
  } catch {
    return normalizeOrderMailRules({});
  }
}
function paidContribution(order) {
  if (!order || order.paymentStatus !== "paid" || order.status === "cancelled") {
    return { paidAmount: 0, paidOrders: 0, unpricedPaid: 0 };
  }
  const validAmount = Number.isSafeInteger(order.totalAmount) && order.totalAmount >= 0;
  // Hoàn một phần: doanh thu chỉ tính phần khách thực trả còn lại.
  const refunded = Number.isSafeInteger(order.refundedAmount) && order.refundedAmount > 0 ? order.refundedAmount : 0;
  return {
    paidAmount: validAmount ? Math.max(0, order.totalAmount - refunded) : 0,
    paidOrders: 1,
    unpricedPaid: validAmount ? 0 : 1,
  };
}
function readBody(req, env, maxBytes = 8000) {
  const expected = new URL(env.NEWSLETTER_SITE_ORIGIN || "https://ororavn.com").origin;
  if (req.headers.origin !== expected) throw Object.assign(new Error("Vui lòng đặt hàng trực tiếp trên website."), { status: 403 });
  if (!String(req.headers["content-type"] || "").startsWith("application/json")) throw Object.assign(new Error("Chỉ nhận dữ liệu JSON."), { status: 415 });
  if (Number(req.headers["content-length"] || 0) > maxBytes) throw Object.assign(new Error("Nội dung quá dài."), { status: 413 });
  let body;
  try { body = typeof req.body === "string" ? JSON.parse(req.body) : req.body; } catch { throw Object.assign(new Error("Dữ liệu không hợp lệ."), { status: 400 }); }
  if (!body || Buffer.byteLength(JSON.stringify(body)) > maxBytes) throw Object.assign(new Error("Dữ liệu không hợp lệ."), { status: 400 });
  return body;
}
function readWebhookBody(req, maxBytes = 16000) {
  if (Number(req.headers?.["content-length"] || 0) > maxBytes) throw Object.assign(new Error("Payload too large."), { status: 413 });
  let body;
  try { body = typeof req.body === "string" ? JSON.parse(req.body) : req.body; } catch { throw Object.assign(new Error("Invalid JSON."), { status: 400 }); }
  if (!body || typeof body !== "object" || Buffer.byteLength(JSON.stringify(body)) > maxBytes) throw Object.assign(new Error("Invalid payload."), { status: 400 });
  return body;
}
// Complete all Firestore reads before inventory or order writes begin.
async function prepareRevenueChange(tx, db, orderId, cur, status, paymentStatus, extra = {}) {
  const next = { ...cur, ...extra, status, paymentStatus };
  const beforePaid = paidContribution(cur);
  const afterPaid = paidContribution(next);
  const deltaAmount = afterPaid.paidAmount - beforePaid.paidAmount;
  const deltaOrders = afterPaid.paidOrders - beforePaid.paidOrders;
  const deltaUnpriced = afterPaid.unpricedPaid - beforePaid.unpricedPaid;
  const orderTime = millis(cur.createdAt);
  let dailyRef = null;
  let dailySnap = null;
  let revenueDay = "";
  let dayOrdersSnap = null;
  if ((deltaAmount || deltaOrders || deltaUnpriced) && Number.isFinite(orderTime) && orderTime > 0) {
    revenueDay = analyticsDay(orderTime);
    dailyRef = db.collection("siteAnalyticsDaily").doc(revenueDay);
    dailySnap = await tx.get(dailyRef);
    if (dailySnap?.data()?.revenueTracked !== true) {
      const dayStart = new Date(`${revenueDay}T00:00:00+07:00`).getTime();
      dayOrdersSnap = await tx.get(
        db.collection("orders")
          .where("createdAt", ">=", new Date(dayStart))
          .where("createdAt", "<", new Date(dayStart + 86400000))
          .limit(500),
      );
    }
  }
  return function writeRevenue() {
    if (dailyRef) {
      const prevDaily = dailySnap?.data() || {};
      if (prevDaily.revenueTracked === true) {
        tx.set(dailyRef, {
          day: revenueDay,
          paidAmount: Math.max(0, (Number.isSafeInteger(prevDaily.paidAmount) ? prevDaily.paidAmount : 0) + deltaAmount),
          paidOrders: Math.max(0, (Number.isSafeInteger(prevDaily.paidOrders) ? prevDaily.paidOrders : 0) + deltaOrders),
          unpricedPaid: Math.max(0, (Number.isSafeInteger(prevDaily.unpricedPaid) ? prevDaily.unpricedPaid : 0) + deltaUnpriced),
          revenueTracked: true,
        }, { merge: true });
      } else if (dayOrdersSnap && dayOrdersSnap.docs.length < 500) {
        let sumAmount = 0, sumOrders = 0, sumUnpriced = 0;
        for (const doc of dayOrdersSnap.docs) {
          const item = doc.id === orderId ? next : doc.data();
          const contrib = paidContribution(item);
          sumAmount += contrib.paidAmount;
          sumOrders += contrib.paidOrders;
          sumUnpriced += contrib.unpricedPaid;
        }
        tx.set(dailyRef, { day: revenueDay, paidAmount: sumAmount, paidOrders: sumOrders, unpricedPaid: sumUnpriced, revenueTracked: true }, { merge: true });
      }
    }
  };
}
function canonicalPromoMailbox(email) {
  const clean = String(email || "").trim().toLowerCase();
  return clean.replace(/^([^@]+)@(gmail\.com|googlemail\.com)$/, (_, local) =>
    local.split("+")[0].replaceAll(".", "") + "@gmail.com");
}
async function preparePromotionRelease(tx, db, current, status, updatedAt) {
  if (status !== "cancelled" || current.status === "cancelled" || !current.promotionCode || current.promotionReleased) {
    return { promoPatch: {}, writePromotionRelease() {} };
  }
  const code = String(current.promotionCode).trim().toUpperCase();
  const promoRef = db.collection("promotions").doc(code);
  const email = String(current.customer?.email || "").trim().toLowerCase();
  const mailbox = canonicalPromoMailbox(email);
  const useRef = mailbox ? promoRef.collection("redemptions").doc(hash(mailbox)) : null;
  const legacyRef = email && mailbox && mailbox !== email ? promoRef.collection("redemptions").doc(hash(email)) : null;
  const refs = [promoRef, ...(useRef ? [useRef] : []), ...(legacyRef ? [legacyRef] : [])];
  const snaps = typeof tx.getAll === "function" ? await tx.getAll(...refs) : await Promise.all(refs.map((r) => tx.get(r)));
  const promoSnap = snaps[0];
  const useSnap = useRef ? snaps[1] : null;
  const legacySnap = legacyRef ? snaps[2] : null;
  return {
    promoPatch: { promotionReleased: true },
    writePromotionRelease() {
      if (promoSnap?.exists) {
        const used = Number(promoSnap.data()?.used) || 0;
        if (used > 0) tx.set(promoRef, { used: Math.max(0, used - 1), updatedAt }, { merge: true });
      }
      if (useSnap?.exists && (Number(useSnap.data()?.used) || 0) > 0) {
        tx.set(useRef, { used: Math.max(0, Number(useSnap.data().used) - 1), updatedAt }, { merge: true });
      } else if (legacySnap?.exists && (Number(legacySnap.data()?.used) || 0) > 0) {
        tx.set(legacyRef, { used: Math.max(0, Number(legacySnap.data().used) - 1), updatedAt }, { merge: true });
      }
    },
  };
}
async function applyOrderTransition(tx, db, ref, current, changes, actor, env, { deferStockShortage = false, activity: activityOptions = {} } = {}) {
  const status = changes.status ?? current.status;
  const paymentStatus = changes.paymentStatus ?? current.paymentStatus;
  const writeRevenue = await prepareRevenueChange(tx, db, ref.id, current, status, paymentStatus, changes.refundedAmount !== undefined ? { refundedAmount: changes.refundedAmount } : {});
  const { promoPatch, writePromotionRelease } = await preparePromotionRelease(tx, db, current, status, changes.updatedAt);
  let stockPatch;
  let stockShortage = "";
  try {
    stockPatch = await settleOrderInventory(tx, db, current, paymentStatus, ref.id, actor.uid, status);
  } catch (error) {
    // A confirmed payment must never be lost because stock is missing: keep the
    // reservation, mark the order paid and let the admin settle stock later.
    if (!deferStockShortage || error.status !== 409) throw error;
    stockShortage = String(error.message || "").slice(0, 300);
    stockPatch = { inventory: { state: "pending_stock", reason: stockShortage, at: changes.updatedAt } };
  }
  const patch = { ...stockPatch, ...promoPatch, ...changes, updatedBy: actor.uid };
  const activity = recordOrderActivity(tx, ref, {
    before: current, after: { ...current, ...patch }, user: actor, createdAt: changes.updatedAt,
    quantity: stockPatch.inventory?.state === "deducted" ? stockPatch.inventory.quantity : undefined,
    ...activityOptions,
  });
  tx.set(ref, patch, { merge: true });
  queueZaloEvents(tx, db, ref, current, patch, env);
  writePromotionRelease();
  writeRevenue();
  return { activity, inventory: stockPatch.inventory || current.inventory || null, stockShortage };
}
async function handlePayosWebhook({ req, res, getDb, sendMail, notifyStore, env, now }) {
  if (!payosConfigured(env)) {
    return res.status(503).json({ error: -1, message: "PayOS not configured" });
  }
  const body = readWebhookBody(req, 16000);
  if (!verifyPayosSignature(body.data, body.signature, env.PAYOS_CHECKSUM_KEY)) {
    return res.status(401).json({ error: -1, message: "Invalid signature" });
  }
  if (body.code !== "00" || body.success === false || body.data?.code !== "00") {
    return res.status(200).json({ error: 0, message: "Ignored" });
  }
  const orderCode = Number(body.data.orderCode);
  if (!Number.isSafeInteger(orderCode) || orderCode <= 0) {
    return res.status(400).json({ error: -1, message: "Invalid orderCode" });
  }
  const db = await getDb();
  const orders = db.collection("orders");
  const found = await orders.where("payos.orderCode", "==", orderCode).limit(1).get();
  if (!found.docs?.length) {
    if (orderCode === 123) {
      return res.status(200).json({ error: 0, message: "Ok" });
    }
    return res.status(200).json({ error: 0, message: "Order not found" });
  }
  const orderDoc = found.docs[0];
  const ref = orders.doc(orderDoc.id);
  const paidAmount = Math.round(Number(body.data.amount) || 0);
  const outcome = await db.runTransaction(async (tx) => {
    const current = await tx.get(ref);
    if (!current.exists) return { status: "missing" };
    const cur = current.data();
    const reference = String(body.data.reference || "");
    const exception = cur.status === "cancelled" ? "cancelled"
      : cur.paymentStatus === "paid" ? "already_paid"
      : paidAmount < cur.totalAmount ? "underpaid" : "";
    if (exception) {
      if (exception === "already_paid" && reference && reference === cur.payos?.reference) return {status:exception};
      const eventRef = ref.collection("paymentExceptions").doc(hash(JSON.stringify([orderCode,reference,paidAmount,body.data.transactionDateTime || ""])));
      if (!(await tx.get(eventRef)).exists) {
        const event = {type:exception, amount:paidAmount, reference, at:new Date(now())};
        tx.set(eventRef,event);
        tx.set(ref,{payos:{...cur.payos,exception:event}}, {merge:true});
      }
      return {status:exception};
    }
    const paidAt = new Date(now());
    const nextPayos = {
      ...(cur.payos || {}),
      orderCode,
      status: "PAID",
      paidAmount,
      reference: String(body.data.reference || ""),
      transactionDateTime: String(body.data.transactionDateTime || ""),
      counterAccountBankName: String(body.data.counterAccountBankName || ""),
      counterAccountNumber: String(body.data.counterAccountNumber || ""),
      counterAccountName: String(body.data.counterAccountName || ""),
    };
    const paidPatch = { paymentStatus: "paid", paymentLinkState: "paid", paidAt, payos: nextPayos, updatedAt: paidAt };
    const { stockShortage } = await applyOrderTransition(tx, db, ref, cur, paidPatch, { uid: "payos", email: "payos@webhook" }, env, { deferStockShortage: true });
    if (stockShortage) {
      const event = { type: "inventory_shortage", amount: paidAmount, reference, at: paidAt, message: stockShortage };
      tx.set(ref.collection("paymentExceptions").doc(hash(JSON.stringify(["inventory_shortage", orderCode, reference]))), event);
      tx.set(ref, { payos: { ...nextPayos, exception: event } }, { merge: true });
    }
    return { status: "paid", code: cur.code, order: { ...cur, ...paidPatch }, stockShortage };
  });
  if (outcome.status === "paid") {
    if (sendMail) {
      const rules = await loadOrderMailRules(db);
      if (shouldSendOrderMail(rules, "payment_confirmed", { paymentMethod: outcome.order.paymentMethod })) {
        try { await sendPaymentConfirmedMail({ db, orderId: orderDoc.id, sendMail, env }); }
        catch { console.error("PayOS payment confirmed; payment email processing did not finish"); }
      }
    }
    if (notifyStore) {
      try { await notifyStore(ref, { code: outcome.code, order: outcome.order, event: "paid" }); }
      catch { console.error("PayOS payment confirmed; store notification did not finish"); }
    }
  }
  if (outcome.stockShortage) console.error("PayOS payment confirmed; stock deduction deferred for order", orderDoc.id);
  return res.status(200).json({ error: 0, message: "Ok", status: outcome.status });
}
const cronAuthorized = (req, env) => Boolean(env.CRON_SECRET) && req.headers.authorization === "Bearer " + env.CRON_SECRET;
async function runPaymentReminders({ db, sendMail, env, now }) {
  const rules = await loadOrderMailRules(db);
  if (!rules.payment_reminder.enabled) return { ok: true, disabled: true, checked: 0, sent: 0 };
  const clockMs = now();
  const cutoff = clockMs - 24 * 60 * 60 * 1000;
  const snap = await db.collection("orders")
    .where("createdAt", ">=", new Date(cutoff))
    .orderBy("createdAt", "desc")
    .limit(200)
    .get();
  const due = snap.docs
    .filter((doc) => {
      const d = doc.data();
      if (d.paymentMethod !== "bank_transfer" || d.paymentStatus === "paid" || d.status === "cancelled" || d.paymentReminderSentAt) return false;
      const dueMs = millis(d.paymentReminderDueAt);
      const createdMs = millis(d.createdAt);
      return dueMs > 0 && dueMs <= clockMs && createdMs >= cutoff;
    })
    .slice(0, 20);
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
async function runCartReminders({ db, sendMail, env, now }) {
  const settings = cartReminderSettings((await db.collection("settings").doc("home").get()).data());
  if (!settings.enabled) return { ok: true, disabled: true, checked: 0, sent: 0 };
  const clockMs = now();
  const dueBefore = clockMs - settings.delayHours * HOUR;
  // Chỉ nhắc nháp trong 48 giờ gần đây; nháp cũ hơn bỏ qua.
  const snap = await db.collection("checkoutDrafts").where("updatedAt", ">=", new Date(clockMs - 48 * HOUR)).orderBy("updatedAt", "asc").limit(100).get();
  const candidates = snap.docs.filter((doc) => { const d = doc.data(); return !d.reminder?.sentAt && !d.convertedAt && millis(d.updatedAt) <= dueBefore; }).slice(0, 20);
  let sent = 0, skipped = 0;
  for (const doc of candidates) {
    const draft = doc.data();
    try {
      // Khách đã đặt (cùng phiên hoặc cùng email sau khi bắt đầu) hoặc đã hủy nhận tin → không nhắc.
      const [order, recent, subscriber] = await Promise.all([
        db.collection("orders").doc(doc.id).get(),
        db.collection("orders").where("customer.email", "==", draft.email).limit(10).get(),
        db.collection("newsletterSubscribers").doc(subscriberId(draft.email)).get(),
      ]);
      const ordered = order.exists || recent.docs.some((item) => millis(item.data().createdAt) >= millis(draft.createdAt) - HOUR);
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
async function runReviewInvites({ db, sendMail, env, now }) {
  const settings = reviewInviteSettings((await db.collection("settings").doc("home").get()).data());
  if (!settings.enabled) return { ok: true, disabled: true, checked: 0, sent: 0 };
  const clockMs = now();
  const dueBefore = clockMs - settings.delayDays * 86400000;
  // Chỉ đơn hoàn tất trong 45 ngày gần đây (và có completedAt — tức hoàn tất sau khi có tính năng này).
  const snap = await db.collection("orders")
    .where("completedAt", ">=", new Date(dueBefore - 45 * 86400000))
    .orderBy("completedAt", "asc")
    .limit(200)
    .get();
  const due = snap.docs.filter((doc) => {
    const d = doc.data();
    return d.status === "completed" && !d.reviewInvite?.sentAt && millis(d.completedAt) <= dueBefore && validOrderEmail(d.customer?.email);
  }).slice(0, 20);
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
export function unpaidOrderSettings(home = {}) {
  const raw = home?.productDetailStyles?.purchaseOptions || {};
  const minutes = Number(raw.unpaidCancelMinutes);
  return { autoCancel: raw.unpaidAutoCancel !== false, minutes: Number.isInteger(minutes) && minutes >= 15 && minutes <= 1440 ? minutes : 60 };
}
const CUSTOMER_ACTOR = { uid: "customer", name: "Khách hàng (tự hủy)", email: "" };
const SYSTEM_ACTOR = { uid: "automatic", name: "Tự động (quá hạn thanh toán)", email: "" };
async function cancelUnpaidOrder({ db, orderId, env, now, fetchImpl, sendMail, reason }) {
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
    const rules = await loadOrderMailRules(db);
    if (shouldSendOrderMail(rules, "cancelled", { paymentMethod: order.paymentMethod, trigger: "timeout" })) {
      try { await deliverStatusMail({ db, orderRef: ref, status: "cancelled", sendMail, env }); } catch { console.error("Unpaid cancel mail failed for order", orderId); }
    }
  }
  return { state: "cancelled" };
}
async function runUnpaidAutoCancel({ db, sendMail, env, now, fetchImpl }) {
  if (!payosConfigured(env)) return { ok: true, skipped: "payos_not_configured", cancelled: 0 };
  const settings = unpaidOrderSettings((await db.collection("settings").doc("home").get()).data());
  if (!settings.autoCancel) return { ok: true, disabled: true, cancelled: 0 };
  const clockMs = now();
  const snap = await db.collection("orders").where("createdAt", ">=", new Date(clockMs - 72 * HOUR)).orderBy("createdAt", "asc").limit(300).get();
  // Chỉ đơn PayOS tạo sau khi có tính năng (cờ unpaidAutoCancel) để không hủy hàng loạt đơn cũ.
  const due = snap.docs.filter((doc) => {
    const d = doc.data();
    return d.unpaidAutoCancel === true && d.paymentMethod === "bank_transfer" && d.paymentStatus !== "paid" && d.status === "new" && d.payos?.orderCode && millis(d.createdAt) <= clockMs - settings.minutes * 60000;
  }).slice(0, 10);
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
async function runDueJobs({ db, sendMail, env, now, fetchImpl }) {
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
import { NEXT_ORDER_STATUSES, ORDER_STATUSES } from "../src/lib/order-flow.js";
const orderCreatedPayload = (result, mailStatus) => ({
  ...(result.transferNote ? { transferNote: result.transferNote } : {}),
  code: result.code,
  productName: result.product.name,
  quantity: result.quantity,
  variantLabel: result.product.variantLabel || "",
  variantId: result.product.variantId || "",
  ...(Array.isArray(result.items) && result.items.length ? { items: result.items } : {}),
  mailStatus,
  subtotal: result.subtotal,
  shippingFee: result.shippingFee ?? null,
  ...(result.promotionCode ? {promotionCode:result.promotionCode,discount:result.discount} : {}),
  totalAmount: result.totalAmount ?? null,
  paymentMethod: result.paymentMethod,
  paymentStatus: result.paymentStatus || "unpaid",
  ...(result.paymentLinkState ? {paymentLinkState:result.paymentLinkState} : {}),
  ...(result.payos?.qrCode ? { payos: Object.fromEntries(["qrCode","bin","accountNumber","accountName","amount","description","checkoutUrl","orderCode"].map(key=>[key,result.payos[key]])) } : {}),
  message: result.shippingFee == null ? "Đã nhận đơn hàng. ORORA sẽ liên hệ xác nhận sản phẩm, phí giao hàng và cách thanh toán." : result.paymentMethod === "bank_transfer" ? "Đã nhận đơn hàng. Vui lòng chuyển khoản theo thông tin bên dưới, ORORA sẽ tự xác nhận khi nhận được tiền." : "Đã nhận đơn hàng. ORORA sẽ liên hệ xác nhận và hỗ trợ thanh toán.",
});
export function createOrderHandler({ getDb, sendMail, notifyStore, schedule, env = process.env, now = () => Date.now(), chooseCodeIndex, fetchImpl }) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (req.method === "GET" && req.query?.dispatchZalo === "1") {
      if (!env.CRON_SECRET || req.headers.authorization !== "Bearer " + env.CRON_SECRET) return res.status(403).json({ message: "Không có quyền chạy lịch." });
      try { return res.status(200).json(await dispatchZalo({ db: await getDb(), env, fetchImpl })); }
      catch { return res.status(503).json({ message: "Chưa xử lý được thông báo Zalo." }); }
    }
    const runners = { dispatchCartReminders: [runCartReminders, "thư nhắc giỏ hàng"], dispatchReviewInvites: [runReviewInvites, "thư mời đánh giá"], dispatchPaymentReminders: [runPaymentReminders, "nhắc thanh toán"], dispatchUnpaidCancel: [runUnpaidAutoCancel, "hủy đơn quá hạn thanh toán"] };
    const runnerKey = req.method === "GET" ? Object.keys(runners).find((key) => req.query?.[key] === "1") : null;
    if (runnerKey) {
      if (!cronAuthorized(req, env)) return res.status(403).json({ message: "Không có quyền chạy lịch." });
      try { return res.status(200).json(await runners[runnerKey][0]({ db: await getDb(), sendMail, env, now, fetchImpl })); }
      catch { return res.status(503).json({ message: "Chưa xử lý được " + runners[runnerKey][1] + "." }); }
    }
    // Lịch chung: dịch vụ hẹn giờ ngoài gọi kèm CRON_SECRET; website gọi "tick" (không cần khóa bí mật, có khóa 1 phút).
    if (req.method === "GET" && (req.query?.dispatchDue === "1" || req.query?.tick === "1")) {
      if (req.query.dispatchDue === "1" && !cronAuthorized(req, env)) return res.status(403).json({ message: "Không có quyền chạy lịch." });
      try {
        // getDb có thể trả thẳng đối tượng (không phải Promise) trên máy chủ thật.
        const task = Promise.resolve().then(() => getDb()).then((db) => runDueJobs({ db, sendMail, env, now, fetchImpl }));
        if (req.query.tick === "1" && schedule) {
          const background = task.catch(() => console.error("Due jobs tick failed"));
          try { schedule(background); } catch { await background; }
          return res.status(202).json({ ok: true });
        }
        const result = await task;
        return res.status(200).json(req.query.tick === "1" ? { ok: true } : result);
      } catch { return res.status(503).json({ message: "Chưa xử lý được lịch." }); }
    }
    if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ message: "Chỉ nhận đơn bằng POST." }); }
    try {
      if (req.query?.payosWebhook === "1") {
        return await handlePayosWebhook({ req, res, getDb, sendMail, notifyStore, env, now });
      }
      const body = readBody(req, env, 24000);
      if (body.action === "saveCheckoutDraft") {
        const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
        const items = cleanDraftItems(body.items);
        if (!uuid(body.draftId) || !validOrderEmail(email) || !items.length) return res.status(400).json({ message: "Nháp đơn không hợp lệ." });
        const db = await getDb();
        const settings = cartReminderSettings((await db.collection("settings").doc("home").get()).data());
        if (!settings.enabled) return res.status(200).json({ ok: true, disabled: true });
        const salt = rateLimitSalt(env);
        if (salt) {
          const wait = await reserveRequestBudget(db, req, { scope: "checkout-draft", cost: 1, budget: 20, windowMs: 10 * 60000, now: now(), salt });
          if (wait) return res.status(200).json({ ok: true, throttled: true });
        }
        const ref = db.collection("checkoutDrafts").doc(body.draftId);
        const at = new Date(now());
        await db.runTransaction(async (tx) => {
          const [draft, order] = await tx.getAll(ref, db.collection("orders").doc(body.draftId));
          if (order.exists || draft.data()?.reminder?.sentAt) return; // Đã đặt hoặc đã nhắc: không ghi đè.
          const name = typeof body.name === "string" ? body.name.trim().slice(0, 100) : "";
          tx.set(ref, { email, name, items, updatedAt: at, expiresAt: new Date(now() + 14 * 24 * HOUR), ...(draft.exists ? {} : { createdAt: at }) }, { merge: true });
        });
        return res.status(200).json({ ok: true });
      }
      if (body.action === "quotePromotion") {
        const code = promotionCode(body.code);
        const db = await getDb();
        const quoteSalt = rateLimitSalt(env);
        if (quoteSalt) {
          const wait = await reserveRequestBudget(db, req, { scope: "promo-quote", cost: 1, budget: 10, windowMs: 10 * 60000, now: now(), salt: quoteSalt });
          if (wait) {
            res.setHeader("Retry-After", String(wait));
            return res.status(429).json({ message: "Bạn đã thử mã ưu đãi quá nhiều lần. Vui lòng thử lại sau ít phút." });
          }
        }
        const promoRef = db.collection("promotions").doc(code);
        const snap = await promoRef.get();
        const rule = snap.data();
        const discount = promotionDiscount(rule, body.subtotal, now());
        const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
        if (rule?.perEmail && validOrderEmail(rawEmail)) {
          const mailbox = canonicalPromoMailbox(rawEmail);
          const redemptions = promoRef.collection("redemptions");
          let used = (await redemptions.doc(hash(mailbox)).get()).data()?.used || 0;
          if (mailbox !== rawEmail) {
            used += (await redemptions.doc(hash(rawEmail)).get()).data()?.used || 0;
          }
          if (used >= rule.perEmail) {
            throw Object.assign(new Error("Email này đã dùng hết lượt ưu đãi."), { status: 400 });
          }
        }
        return res.status(200).json({ code, discount });
      }
      if (body.action === "cancelUnpaidOrder") {
        if (!uuid(body.requestId)) return res.status(400).json({ message: "Mã phiên đơn hàng không hợp lệ." });
        const db = await getDb();
        const salt = rateLimitSalt(env);
        if (salt) {
          const wait = await reserveRequestBudget(db, req, { scope: "cancel-unpaid", cost: 1, budget: 10, windowMs: 10 * 60000, now: now(), salt });
          if (wait) { res.setHeader("Retry-After", String(wait)); return res.status(429).json({ message: "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút." }); }
        }
        const snap = await db.collection("orders").doc(body.requestId).get();
        if (snap.exists && now() - millis(snap.data().createdAt) > 24 * HOUR) return res.status(409).json({ message: "Đơn đã quá 24 giờ. Vui lòng liên hệ ORORA để hủy đơn." });
        try {
          const result = await cancelUnpaidOrder({ db, orderId: body.requestId, env, now, fetchImpl, sendMail, reason: "customer" });
          if (result.state === "missing") return res.status(404).json({ message: "Không tìm thấy đơn hàng." });
          if (result.state === "paid") return res.status(200).json({ state: "paid", paymentStatus: "paid", message: "ORORA đã nhận được thanh toán nên đơn được giữ lại." });
          if (result.state === "kept") return res.status(409).json({ state: "kept", message: "Đơn đã được ORORA xử lý nên không hủy được tại đây. Vui lòng liên hệ ORORA." });
          return res.status(200).json({ state: "cancelled", message: "Đã hủy đơn. Sản phẩm đã được trả lại kho." });
        } catch {
          return res.status(503).json({ message: "Chưa kiểm tra được thanh toán nên chưa hủy đơn. Vui lòng thử lại sau ít phút." });
        }
      }
      if (body.action === "checkPaymentStatus") {
        if (!uuid(body.requestId)) return res.status(400).json({ message: "Mã phiên đơn hàng không hợp lệ." });
        const db = await getDb();
        const orderRef = db.collection("orders").doc(body.requestId);
        const snap = await orderRef.get();
        if (!snap.exists) return res.status(404).json({ message: "Không tìm thấy đơn hàng." });
        const d = snap.data();
        if (d.paymentLinkState === "pending" && now() - millis(d.createdAt) > 30000) {
          // The background link task did not finish: persist the static VietQR fallback
          // and send the confirmation mail it would have sent.
          // Chỉ một bên được chuyển đơn khỏi "pending": ai ghi trước thì thắng. Luôn trả trạng thái mới nhất
          // đọc trong transaction (có thể tác vụ nền vừa ghi link PayOS "ready").
          const { switched, latest } = await db.runTransaction(async (tx) => {
            const current = (await tx.get(orderRef)).data() || {};
            if (current.paymentLinkState !== "pending") return { switched: false, latest: current };
            tx.set(orderRef, { paymentLinkState: "manual" }, { merge: true });
            return { switched: true, latest: { ...current, paymentLinkState: "manual" } };
          });
          Object.assign(d, latest);
          if (switched && sendMail && d.confirmationMail?.state === "awaiting_payment") {
            const mail = sendOrderConfirmation({ db, orderId: body.requestId, sendMail, env }).catch(() => console.error("Stale PayOS link fallback mail did not finish"));
            if (schedule) schedule(mail); else await mail;
          }
        }
        return res.status(200).json({ paymentLinkState: d.paymentLinkState || null, ...(d.payos?.qrCode ? {payos:{orderCode:d.payos.orderCode, qrCode:d.payos.qrCode, checkoutUrl:d.payos.checkoutUrl, bin:d.payos.bin, accountNumber:d.payos.accountNumber,accountName:d.payos.accountName,amount:d.payos.amount,description:d.payos.description}} : {}), paymentStatus: d.paymentStatus || "unpaid", status: d.status || "new", paidAt: millis(d.paidAt) || null });
      }
      const promo = body.promotionCode ? promotionCode(body.promotionCode) : "";
      // Nguồn khách (UTM/trang giới thiệu) chỉ dùng cho báo cáo; làm sạch, không ảnh hưởng tính tiền.
      const sourceText = (value, limit) => String(value || "").toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, limit);
      const orderSource = body.source && typeof body.source === "object" && sourceText(body.source.name, 40)
        ? { name: sourceText(body.source.name, 40), medium: sourceText(body.source.medium, 40), campaign: sourceText(body.source.campaign, 80) }
        : null;
      const customer = Object.fromEntries(["name", "phone", "email", "address", "note"].map((key) => [key, typeof body[key] === "string" ? body[key].trim() : ""]));
      const delivery = await resolveDeliveryAddress(body);
      if (delivery) Object.assign(customer, delivery);
      customer.email = customer.email.toLowerCase();
      customer.phone = customer.phone.replace(/[\s().-]/g, "");
      // Gói quà và thiệp lời nhắn (miễn phí, không ảnh hưởng tiền đơn).
      const giftMessage = typeof body.gift?.message === "string" ? [...body.gift.message].filter((ch) => ch === "\n" || ch.charCodeAt(0) >= 32).join("").trim() : "";
      if (giftMessage.length > 200) return res.status(400).json({ message: "Lời nhắn trên thiệp tối đa 200 ký tự." });
      const gift = body.gift && typeof body.gift === "object" && (body.gift.wrap === true || giftMessage) ? { wrap: body.gift.wrap === true, message: giftMessage } : null;
      const isMulti = Array.isArray(body.items);
      const rawItems = isMulti
        ? body.items
        : [{ productId: body.productId, quantity: body.quantity, variantId: body.variantId, expectedVariantLabel: body.expectedVariantLabel, expectedPriceText: body.expectedPriceText }];
      if (!uuid(body.requestId) || !rawItems.length || rawItems.length > 50 || customer.name.length < 2 || customer.name.length > 100 || !validOrderPhone(customer.phone) || !validOrderEmail(customer.email) || customer.address.length < 10 || customer.address.length > 500 || customer.note.length > 1000 || body.consent !== true || !Object.hasOwn(PAYMENT_LABELS, body.paymentMethod)) {
        return res.status(400).json({ message: "Kiểm tra họ tên, số điện thoại, email, địa chỉ, số lượng và xác nhận đồng ý." });
      }
      for (const item of rawItems) {
        if (!item || typeof item.productId !== "string" || !/^[a-zA-Z0-9_-]{1,150}$/.test(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_ORDER_QUANTITY) {
          return res.status(400).json({ message: "Kiểm tra họ tên, số điện thoại, email, địa chỉ, số lượng và xác nhận đồng ý." });
        }
        if (item.variantId !== undefined && (typeof item.variantId !== "string" || (item.variantId && !/^[a-zA-Z0-9_-]{1,100}$/.test(item.variantId)))) {
          return res.status(400).json({ message: "Chọn dung tích hợp lệ." });
        }
      }
      const digest = isMulti
        ? hash(JSON.stringify({ items: rawItems.map((item) => ({ productId: item.productId, quantity: item.quantity, ...(item.variantId ? { variantId: item.variantId } : {}) })), paymentMethod: body.paymentMethod, customer, ...(promo ? {promo, expectedDiscount:body.expectedDiscount} : {}) }))
        : hash(JSON.stringify({ ...(body.variantId ? { variantId: body.variantId } : {}), productId: body.productId, quantity: body.quantity, paymentMethod: body.paymentMethod, customer, ...(promo ? {promo, expectedDiscount:body.expectedDiscount} : {}) }));
      const db = await getDb();
      const order = db.collection("orders").doc(body.requestId);
      const salt = rateLimitSalt(env);
      const clockMs = now();
      const limitRules = salt ? [
        { scope: "orders", cost: 1, budget: 8, now: clockMs, salt },
        { scope: "orders-email", cost: 1, budget: 5, windowMs: 86400000, now: clockMs, salt, key: customer.email },
      ] : [];
      const limitRefs = limitRules.map((rule) => rateLimitDocRef(db, req, rule));
      const createdAt = new Date(clockMs);
      const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(createdAt).map(({ type, value }) => [type, value]));
      const orderDate = `${parts.year}-${parts.month}-${parts.day}`;
      const codePool = db.collection("orderCodePools").doc(body.paymentMethod === "cod" ? "C" : "B");
      const uniqueProductIds = [...new Set(rawItems.map((item) => item.productId))];
      const uniqueVariantStockKeys = [...new Set(rawItems.filter((item) => item.variantId).map((item) => inventoryDocId(item.productId, item.variantId)))];
      const orderMailRules = await loadOrderMailRules(db);
      const txOutcome = await db.runTransaction(async (tx) => {
        const productRefs = uniqueProductIds.map((pid) => db.collection("products").doc(pid));
        const stockRefs = uniqueProductIds.map((pid) => db.collection("inventory").doc(pid));
        const variantStockRefs = uniqueVariantStockKeys.map((key) => db.collection("inventory").doc(key));
        const draftRef = db.collection("checkoutDrafts").doc(body.requestId);
        const snaps = await tx.getAll(order, db.collection("settings").doc("home"), codePool, ...productRefs, ...stockRefs, ...variantStockRefs, ...limitRefs, draftRef);
        const draftSnap = snaps.at(-1);
        const [existing, settings, pool] = snaps;
        const productOffset = 3;
        const stockOffset = productOffset + uniqueProductIds.length;
        const variantOffset = stockOffset + uniqueProductIds.length;
        const limitOffset = variantOffset + uniqueVariantStockKeys.length;
        const productSnaps = new Map(uniqueProductIds.map((pid, idx) => [pid, snaps[productOffset + idx]]));
        const stockSnaps = new Map(uniqueProductIds.map((pid, idx) => [pid, snaps[stockOffset + idx]]));
        const variantStockSnaps = new Map(uniqueVariantStockKeys.map((key, idx) => [key, snaps[variantOffset + idx]]));
        if (existing.exists) {
          if (existing.data().requestHash !== digest) throw Object.assign(new Error("Đơn này đã được tiếp nhận. Vui lòng liên hệ ORORA nếu muốn thay đổi thông tin."), { status: 409 });
          if ((existing.data().marketingConsent===true)!==(body.marketingConsent===true)) {
            const prior=existing.data().marketingConsent ? "có chọn nhận tin" : "không chọn nhận tin";
            throw Object.assign(new Error(`Đơn ${existing.data().code} đã được tiếp nhận với lựa chọn “${prior}”. Bạn có thể tra cứu đơn hoặc hủy nhận tin qua liên kết trong email.`),{status:409});
          }
          return { record: existing.data(), created: false, rateLimited: 0 };
        }
        const limitWrites = [];
        for (let i = 0; i < limitRules.length; i += 1) {
          const check = evaluateRateLimit(snaps[limitOffset + i]?.data(), limitRules[i]);
          if (check.wait) return { record: null, created: false, rateLimited: check.wait };
          limitWrites.push([limitRefs[i], check.write]);
        }
        const resolvedItems = [];
        const qtyByStockTarget = new Map();
        for (const item of rawItems) {
          const product = productSnaps.get(item.productId);
          if (!product?.exists || product.data().active === false) throw Object.assign(new Error("Sản phẩm hiện không nhận đặt hàng."), { status: 404 });
        }
        if (!availablePaymentMethods(settings.data() || {}).includes(body.paymentMethod)) throw Object.assign(new Error("Phương thức thanh toán đã thay đổi. Hãy tải lại trang và chọn lại."), { status: 400 });
        for (const item of rawItems) {
          const product = productSnaps.get(item.productId);
          const data = product.data();
          if (data.volumeOptions !== undefined && validateVolumeOptions(data.volumeOptions)) throw Object.assign(new Error("Dung tích sản phẩm chưa được cấu hình hợp lệ. Vui lòng liên hệ ORORA."), { status: 409 });
          const options = productVolumeOptions(data);
          const variant = selectedVolumeOption(options, item.variantId);
          if ((item.variantId && variant?.id !== item.variantId) || (options.length && !variant)) throw Object.assign(new Error("Chọn dung tích hợp lệ trước khi đặt hàng."), { status: 400 });
          if (item.expectedVariantLabel !== undefined && item.expectedVariantLabel !== (variant?.label || "")) throw Object.assign(new Error("Dung tích vừa thay đổi. Hãy tải lại trang và chọn lại."), { status: 409 });
          const priceText = volumePriceText(data, variant);
          const unitPrice = parseVndPrice(priceText);
          if (item.expectedPriceText !== undefined && !sameVndPrice(item.expectedPriceText, priceText)) throw Object.assign(new Error("Giá sản phẩm vừa thay đổi. Hãy tải lại trang để xem giá mới trước khi đặt."), { status: 409 });
          resolvedItems.push({
            id: product.id,
            name: String(data.name || ""),
            image: String(data.image || ""),
            priceText,
            unitPrice,
            quantity: item.quantity,
            ...(variant ? { variantId: variant.id, variantLabel: variant.label } : {}),
          });
          const vId = variant?.id || "";
          const vKey = vId ? inventoryDocId(product.id, vId) : product.id;
          const vSnap = vId ? variantStockSnaps.get(vKey) : null;
          const hasVariantStock = Boolean(vId && vSnap?.exists && Number.isSafeInteger(vSnap.data()?.quantity) && vSnap.data().quantity >= 0);
          const targetKey = hasVariantStock ? vKey : product.id;
          const prev = qtyByStockTarget.get(targetKey);
          qtyByStockTarget.set(targetKey, {
            productId: product.id,
            variantId: hasVariantStock ? vId : "",
            quantity: (prev?.quantity || 0) + item.quantity,
            variantSnap: hasVariantStock ? vSnap : null,
          });
        }
        const subtotal = resolvedItems.some((item) => item.unitPrice === null)
          ? null
          : resolvedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
        const shipping = shippingFeeFor(settings.data()?.shippingSettings, delivery?.provinceCode, delivery?.wardCode,subtotal);
        if (settings.data()?.shippingSettings?.enabled === true && shipping.fee === null) throw Object.assign(new Error(shipping.reason), { status: 400 });
        if (body.expectedShippingFee !== undefined && body.expectedShippingFee !== shipping.fee) throw Object.assign(new Error("Phí giao hàng vừa thay đổi. Hãy tải lại trang để kiểm tra tổng tiền trước khi đặt."), { status: 409 });
        let discount = 0;
        let promoRef, promoUsed, customerUseRef, customerUses, legacyUseRef;
        if (promo) {
          promoRef = db.collection("promotions").doc(promo);
          const rule = (await tx.get(promoRef)).data();
          discount = promotionDiscount(rule,subtotal,now());
          if (discount !== body.expectedDiscount) throw Object.assign(new Error("Ưu đãi đã thay đổi. Vui lòng áp dụng lại mã."),{status:409});
          const mailbox = customer.email.replace(/^([^@]+)@(gmail\.com|googlemail\.com)$/, (_, local) =>
            local.split("+")[0].replaceAll(".", "") + "@gmail.com");
          const redemptions = promoRef.collection("redemptions");
          customerUseRef = redemptions.doc(hash(mailbox));
          customerUses = ((await tx.get(customerUseRef)).data()?.used || 0) + 1;
          if (mailbox !== customer.email) {
            const oldRef = redemptions.doc(hash(customer.email));
            const oldUses = (await tx.get(oldRef)).data()?.used || 0;
            if (oldUses) {
              customerUses += oldUses;
              legacyUseRef = oldRef;
            }
          }
          if (rule.perEmail && customerUses > rule.perEmail) throw Object.assign(new Error("Email này đã dùng hết lượt ưu đãi."),{status:400});
          promoUsed = (rule.used || 0) + 1;
        }
        const totalQuantity = resolvedItems.reduce((sum, item) => sum + item.quantity, 0);
        const totalAmount = subtotal === null || shipping.fee === null ? null : subtotal - discount + shipping.fee;
        const allocated = allocateOrderCode(pool.data(), body.paymentMethod, chooseCodeIndex);
        const first = resolvedItems[0];
        const summaryProduct = resolvedItems.length === 1
          ? { id: first.id, name: first.name, image: first.image, priceText: first.priceText, unitPrice: first.unitPrice, ...(first.variantId ? { variantId: first.variantId, variantLabel: first.variantLabel } : {}) }
          : { id: first.id, name: `${first.name} (+${resolvedItems.length - 1} sản phẩm khác)`, image: first.image, priceText: subtotal === null ? "" : String(subtotal), unitPrice: null };
        const deferBankMail = body.paymentMethod === "bank_transfer" && Number.isSafeInteger(totalAmount) && totalAmount > 0 && payosConfigured(env);
        const sendReceivedOnCreate = shouldSendOrderMail(orderMailRules, "received", {
          paymentMethod: body.paymentMethod,
          isPayosPending: deferBankMail,
          trigger: "on_order_created",
        });
        const reminderMinutes = orderMailRules.payment_reminder.delayMinutes || 5;
        const record = {
          ...(deferBankMail ? {payos:{orderCode:allocatePayosOrderCode(allocated.code)}, paymentLinkState:"pending"} : {}),
          code: allocated.code,
          orderDate,
          customer,
          quantity: totalQuantity,
          product: summaryProduct,
          ...(resolvedItems.length > 1 ? { items: resolvedItems } : {}),
          subtotal, totalAmount, ...(promo ? {promotionCode:promo,discount} : {}),
          paymentMethod: body.paymentMethod,
          confirmationMail: { state: sendReceivedOnCreate ? "pending" : deferBankMail ? "awaiting_payment" : "skipped", updatedAt: createdAt },
          ...(deferBankMail ? { ...(orderMailRules.payment_reminder.enabled ? { paymentReminderDueAt: new Date(clockMs + reminderMinutes * 60 * 1000) } : {}), unpaidAutoCancel: true } : {}),
          paymentStatus: "unpaid", shippingFee: shipping.fee, status: "new", channel: "website", createdAt, requestHash: digest,
          ...(orderSource ? { source: orderSource } : {}),
        };
        const reservationPlans = [];
        for (const entry of qtyByStockTarget.values()) {
          reservationPlans.push(await prepareOrderInventoryReservation(tx, db, entry.productId, entry.quantity, stockSnaps.get(entry.productId), entry.variantId, entry.variantSnap));
        }
        if (gift) record.gift = gift;
        if (body.marketingConsent === true) {
          const ref = db.collection("newsletterSubscribers").doc(hash(customer.email));
          const previous = await tx.get(ref);
          record.marketingConsent = true;
          if (!previous.exists) tx.set(ref,{email:customer.email,status:"active",source:"checkout",consentVersion:"checkout-marketing-v1",consentAt:createdAt,createdAt,updatedAt:createdAt});
        }
        const reservedTargets = {};
        for (const plan of reservationPlans) {
          if (plan.targetKey && plan.reservedQty > 0) reservedTargets[plan.targetKey] = (reservedTargets[plan.targetKey] || 0) + plan.reservedQty;
          tx.set(plan.ref, plan.data, { merge: true });
        }
        if (Object.keys(reservedTargets).length) record.reservedTargets = reservedTargets;
        for (const [ref, write] of limitWrites) tx.set(ref, write);
        if (promoRef) {
          tx.set(promoRef,{used:promoUsed},{merge:true});
          tx.set(customerUseRef,{used:customerUses});
          if (legacyUseRef) tx.set(legacyUseRef, { used: 0 });
        }
        setupTransferRequest(tx, db, order, record, settings.data()?.productDetailStyles?.purchaseOptions, env);
        if (draftSnap?.exists) tx.set(draftRef, { convertedAt: createdAt, convertedOrder: allocated.code }, { merge: true });
        tx.set(order, record); tx.set(codePool, { ...allocated.pool, updatedAt: createdAt });
        return { record, created: true, rateLimited: 0 };
      });
      if (txOutcome.rateLimited) {
        res.setHeader("Retry-After", String(txOutcome.rateLimited));
        return res.status(429).json({ message: "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút hoặc liên hệ ORORA." });
      }
      const { record: result, created } = txOutcome;
      if (!created) return res.status(201).json(orderCreatedPayload(result, result.confirmationMail?.state || "pending"));
      const prepareLink = async () => {
        if (result.paymentMethod === "bank_transfer" && Number.isSafeInteger(result.totalAmount) && result.totalAmount > 0 && payosConfigured(env)) {
          try {
            const siteOrigin = new URL(env.NEWSLETTER_SITE_ORIGIN || "https://ororavn.com").origin;
            const payosItems = Array.isArray(result.items) && result.items.length
              ? result.items.map((item) => ({ name: item.variantLabel ? `${item.name} (${item.variantLabel})` : item.name, quantity: item.quantity, price: item.unitPrice ?? result.totalAmount }))
              : [{ name: result.product.variantLabel ? `${result.product.name} (${result.product.variantLabel})` : result.product.name, quantity: result.quantity, price: result.product.unitPrice ?? result.totalAmount }];
            const payosData = await createPayosPaymentLink({
              orderCode: result.payos.orderCode,
              displayCode: result.code,
              templateCompatibleNote: Boolean(result.transferNote),
              amount: result.totalAmount,
              buyerName: result.customer?.name || "",
              buyerEmail: result.customer?.email || "",
              buyerPhone: result.customer?.phone || "",
              buyerAddress: result.customer?.address || "",
              items: payosItems,
              siteOrigin,
              env,
              fetchImpl,
            });
            if (payosData) {
              result.payos = payosData;
              result.paymentLinkState="ready";
              // Chỉ chuyển "pending" → "ready". Nếu khách đã được chuyển sang VietQR tĩnh ("manual") thì giữ nguyên
              // để màn hình và email không mâu thuẫn nhau.
              const outcome = await db.runTransaction(async tx=>{
                const latest=(await tx.get(order)).data();
                if(latest?.paymentStatus==="paid"||latest?.paymentLinkState!=="pending")return {applied:false,latest};
                tx.set(order,{payos:payosData,paymentLinkState:"ready"},{merge:true});
                return {applied:true};
              });
              if(!outcome.applied){result.paymentLinkState=outcome.latest?.paymentLinkState||"manual";result.payos=outcome.latest?.payos||{orderCode:payosData.orderCode};}
            }
          } catch (err) {
            result.paymentLinkState="manual";
            await db.runTransaction(async tx=>{
              const latest=(await tx.get(order)).data();
              if(latest?.paymentLinkState==="pending")tx.set(order,{paymentLinkState:"manual"},{merge:true});
            });
            console.error("PayOS payment link creation failed; falling back to static VietQR:", err?.message || err);
            if (result.confirmationMail?.state === "awaiting_payment" && sendMail && shouldSendOrderMail(orderMailRules, "received", { paymentMethod: "bank_transfer", isPayosPending: false, trigger: "on_order_created" })) {
              try {
                const outcome = await sendOrderConfirmation({ db, orderId: body.requestId, sendMail, env });
                if (outcome?.state) result.confirmationMail = { ...(result.confirmationMail || {}), state: outcome.state };
              } catch {
                console.error("PayOS fallback confirmation mail did not finish");
              }
            }
          }
        }
      };
      const preparePayment = async () => {
        await prepareLink();
        if (result.transferNote) {
          try { await dispatchZalo({ db, env, fetchImpl, transferOrderId: body.requestId }); }
          catch { console.error("Zalo transfer request processing did not finish"); }
        }
      };
      if(schedule) schedule(preparePayment()); else await preparePayment();
      let mailStatus = result.confirmationMail?.state || "pending";
      const shouldSendImmediate = mailStatus === "pending";
      const completeMail = async () => {
        if (!shouldSendImmediate) return;
        try { const outcome = await sendOrderConfirmation({ db, orderId: body.requestId, sendMail, env }); mailStatus = outcome.state || mailStatus; }
        catch { console.error("Order accepted; confirmation mail processing did not finish"); }
      };
      const task = Promise.all([completeMail(), notifyStore?.(order, { code: result.code, order: result })]);
      if (schedule) {
        try { schedule(task); } catch { await task; }
      } else await task;
      return res.status(201).json(orderCreatedPayload(result, mailStatus));
    } catch (error) {
      return res.status(error.status || 503).json({ message: error.status ? error.message : "Chưa xác nhận được đơn. Vui lòng thử gửi lại hoặc liên hệ ORORA." });
    }
  };
}
export function createAdminOrdersHandler({ getDb, verifyToken, sendMail, lookupUser, checkOutlook, env = process.env, clock = () => Date.now(), fetchImpl }) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!["GET", "POST"].includes(req.method)) { res.setHeader("Allow", "GET, POST"); return res.status(405).json({ message: "Phương thức không được hỗ trợ." }); }
    if (req.method === "GET" && req.query?.whoami === "1") {
      try {
        const { user: who, permissions } = await resolveAdminPermissions(req, { verifyToken, getDb, env });
        return res.status(200).json({ ok: true, uid: who.uid, email: who.email || "", permissions });
      } catch (error) {
        return res.status(error.status || 403).json({ message: error.message });
      }
    }
    let user;
    try {
      user = await requireAdmin(req, { verifyToken, getDb, env, primaryEnvKey: "ORDER_ADMIN_UIDS", deniedMessage: "Tài khoản này chưa được cấp quyền quản lý đơn hàng." });
    } catch (error) {
      return res.status(error.status || 403).json({ message: error.message });
    }
    try {
      const db = await getDb();
      const orders = db.collection("orders");
      if (req.method === "GET" && req.query?.promotions === "1") {
        const list = await db.collection("promotions").get();
        return res.status(200).json({promotions:list.docs.map(doc=>({code:doc.id,...doc.data()}))});
      }
      if (req.method === "GET" && req.query?.promotionUsage) {
        const code = promotionCode(req.query.promotionUsage);
        const snap = await orders.where("promotionCode", "==", code).get();
        const usedOrders = snap.docs
          .map((doc) => {
            const d = doc.data();
            return {
              id: doc.id,
              code: d.code || "",
              customerName: d.customer?.name || "",
              customerPhone: d.customer?.phone || "",
              customerEmail: d.customer?.email || "",
              discount: Number(d.discount) || 0,
              subtotal: d.subtotal ?? null,
              totalAmount: d.totalAmount ?? null,
              status: d.status || "new",
              paymentStatus: d.paymentStatus || "unpaid",
              createdAt: millis(d.createdAt),
            };
          })
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        const totalDiscount = usedOrders.reduce((sum, item) => sum + item.discount, 0);
        return res.status(200).json({ code, orders: usedOrders, totalDiscount });
      }
      if (req.method === "GET" && req.query?.cartReminderStats === "1") {
        const since = new Date(clock() - 30 * 24 * HOUR);
        const snap = await db.collection("checkoutDrafts").where("updatedAt", ">=", since).limit(1000).get();
        let sent = 0, recovered = 0, converted = 0;
        for (const doc of snap.docs) {
          const d = doc.data();
          if (d.reminder?.sentAt) sent += 1;
          if (d.convertedAt) converted += 1;
          if (d.reminder?.sentAt && d.convertedAt && millis(d.convertedAt) >= millis(d.reminder.sentAt)) recovered += 1;
        }
        return res.status(200).json({ drafts: snap.docs.length, sent, recovered, converted });
      }
      if (req.method === "GET" && req.query?.reviewPendingCount === "1") {
        const snapshot = await db.collection("productReviews").where("status", "==", "pending").count().get();
        return res.status(200).json({ count: snapshot.data().count });
      }
      if (req.method === "GET" && typeof req.query?.reviews === "string") {
        const status = REVIEW_STATUSES.includes(req.query.reviews) ? req.query.reviews : "pending";
        const snap = await db.collection("productReviews").where("status", "==", status).limit(200).get();
        const reviews = snap.docs.map((doc) => { const d = doc.data(); return { id: doc.id, ...d, createdAt: millis(d.createdAt), updatedAt: millis(d.updatedAt), approvedAt: millis(d.approvedAt), moderatedAt: millis(d.moderatedAt) }; })
          .sort((a, b) => b.createdAt - a.createdAt);
        const pendingCount = status === "pending" ? reviews.length : (await db.collection("productReviews").where("status", "==", "pending").count().get()).data().count;
        return res.status(200).json({ reviews, pendingCount });
      }
      if (req.method === "GET" && req.query?.mailReviewCount === "1") {
        const snapshot = await db.collection(reviewCollection("orders")).where("issueAt", ">", 0).count().get();
        return res.status(200).json({count:snapshot.data().count});
      }
      if (req.method === "GET" && req.query?.mailReview === "1") return res.status(200).json(await reviewPage(db.collection(reviewCollection("orders")), req.query));
      if (req.method === "GET" && req.query?.summary === "1") {
        const statuses = ["new", "confirmed", "shipping", "completed", "cancelled"];
        const [statusCounts, latest] = await Promise.all([
          Promise.all(statuses.map((status) => orders.where("status", "==", status).count().get())),
          orders.orderBy("createdAt", "desc").limit(1).get(),
        ]);
        const counts = Object.fromEntries(statuses.map((status, index) => [status, statusCounts[index].data().count]));
        counts.all = statuses.reduce((sum, status) => sum + counts[status], 0);
        const doc = latest.docs[0];
        return res.status(200).json({ pendingCount: counts.new, counts, latestOrder: doc ? { id: doc.id, code: doc.data().code || "", status: doc.data().status, createdAt: millis(doc.data().createdAt) } : null, checkedAt: clock() });
      }
      if (req.method === "GET" && req.query?.id) {
        if (!uuid(req.query.id) || (req.query.activityCursor && !uuid(req.query.activityCursor))) return res.status(400).json({ message: "Đơn hàng hoặc trang nhật ký không hợp lệ." });
        const ref = orders.doc(req.query.id);
        let activityQuery = ref.collection("activityEvents").orderBy("createdAt", "desc").limit(30);
        if (req.query.activityCursor) {
          const last = await ref.collection("activityEvents").doc(req.query.activityCursor).get();
          if (!last.exists) return res.status(400).json({ message: "Không tìm thấy mốc nhật ký. Hãy tải lại chi tiết đơn." });
          activityQuery = activityQuery.startAfter(last);
        }
        const [order, activityPage, history] = await Promise.all([
          ref.get(), activityQuery.get(), req.query.activityCursor ? Promise.resolve(null) : ref.collection("mailEvents").orderBy("createdAt", "desc").limit(50).get(),
        ]);
        if (!order.exists) return res.status(404).json({ message: "Không tìm thấy đơn hàng." });
        const activity = { activities: activityPage.docs.map((doc) => ({ id: doc.id, ...doc.data(), createdAt: millis(doc.data().createdAt) })), nextActivityCursor: activityPage.docs.length === 30 ? activityPage.docs.at(-1).id : null };
        if (req.query.activityCursor) return res.status(200).json(activity);
        const data = { ...order.data() }; delete data.requestHash;
        return res.status(200).json({ order: { id: order.id, ...data, ...(Array.isArray(data.refunds) ? { refunds: data.refunds.map((item) => ({ ...item, at: millis(item.at) })) } : {}), ...(data.payos?.exception ? { payos: { ...data.payos, exception: { ...data.payos.exception, at: millis(data.payos.exception.at) } } } : {}), createdAt: millis(data.createdAt), updatedAt: millis(data.updatedAt) }, mails: await resolveMailActors(history.docs.map((doc) => ({ id: doc.id, ...doc.data(), createdAt: millis(doc.data().createdAt), updatedAt: millis(doc.data().updatedAt) })), lookupUser), ...activity });
      }
      if (req.method === "GET") {
        const historyOnly = req.query?.mailHistory === "1";
        const bounceOnly = req.query?.mailBounceSummary === "1";
        const rawQuery = typeof req.query?.q === "string" ? req.query.q.trim() : "";
        const rawStatus = typeof req.query?.status === "string" ? req.query.status.trim() : "";
        const formatOrderDoc = (doc) => {
          const { requestHash: _private, ...data } = doc.data();
          void _private;
          return { id: doc.id, ...data, ...(Array.isArray(data.refunds) ? { refunds: data.refunds.map((item) => ({ ...item, at: millis(item.at) })) } : {}), ...(data.payos?.exception ? { payos: { ...data.payos, exception: { ...data.payos.exception, at: millis(data.payos.exception.at) } } } : {}), createdAt: millis(data.createdAt), updatedAt: millis(data.updatedAt) };
        };
        if (!historyOnly && !bounceOnly && rawQuery) {
          const fold = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
          const lookups = [];
          const upper = rawQuery.toUpperCase();
          if (/^[A-Z0-9_-]{3,40}$/i.test(upper)) {
            lookups.push(orders.where("code", "==", upper).limit(25).get());
          }
          if (rawQuery.includes("@")) {
            lookups.push(orders.where("customer.email", "==", rawQuery.toLowerCase()).limit(50).get());
          }
          const normalizedPhone = normalizeTrackingPhone(rawQuery);
          if (normalizedPhone) {
            const variants = [normalizedPhone, `+${normalizedPhone}`];
            if (normalizedPhone.startsWith("0") && [10, 11].includes(normalizedPhone.length)) {
              variants.push(`84${normalizedPhone.slice(1)}`, `+84${normalizedPhone.slice(1)}`);
            }
            lookups.push(orders.where("customer.phone", "in", [...new Set(variants)]).limit(50).get());
          }
          if (uuid(rawQuery)) {
            lookups.push(orders.doc(rawQuery).get().then((snap) => ({ docs: snap.exists ? [snap] : [] })));
          }
          const snaps = lookups.length ? await Promise.all(lookups) : [];
          const found = new Map();
          for (const snap of snaps) {
            for (const doc of snap.docs || []) found.set(doc.id, formatOrderDoc(doc));
          }
          if (!found.size) {
            const needle = fold(rawQuery);
            const recent = await orders.orderBy("createdAt", "desc").limit(200).get();
            for (const doc of recent.docs) {
              const formatted = formatOrderDoc(doc);
              const haystack = [
                formatted.code,
                formatted.customer?.name,
                formatted.customer?.phone,
                formatted.customer?.email,
                formatted.product?.name,
                ...(Array.isArray(formatted.items) ? formatted.items.map((item) => item?.name) : []),
              ].map(fold).join(" ");
              if (haystack.includes(needle)) found.set(doc.id, formatted);
            }
          }
          const list = [...found.values()].sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
          return res.status(200).json({ orders: list, nextCursor: null, serverSearch: true });
        }
        const pageSize = historyOnly || bounceOnly ? 20 : 50;
        const customerEmail = req.query?.customerEmail;
        if (customerEmail && (typeof customerEmail !== "string" || !validOrderEmail(customerEmail))) return res.status(400).json({message:"Email chưa hợp lệ."});
        let query = customerEmail ? orders.where("customer.email", "==", customerEmail.toLowerCase()).limit(pageSize) : orders.orderBy("createdAt", "desc").limit(pageSize);
        const filterStatus = !historyOnly && !bounceOnly && ORDER_STATUSES.includes(rawStatus);
        if (filterStatus) query=orders.where("status","==",rawStatus).orderBy("createdAt","desc").limit(pageSize);
        if(req.query?.paymentExceptions==="1") query=orders.orderBy("payos.exception.at","desc").limit(pageSize);
        let last;
        if (req.query?.cursor) {
          if (!uuid(req.query.cursor)) return res.status(400).json({ message: "Trang không hợp lệ." });
          last = await orders.doc(req.query.cursor).get();
          if (last.exists) query = query.startAfter(last);
          else return res.status(400).json({ message: "Không tìm thấy mốc phân trang. Hãy tải lại danh sách." });
        }
        let page;
        try {
          page = await query.get();
        } catch (error) {
          const missingIndex = [9, "failed-precondition"].includes(error.code) && /index/i.test(error.message);
          if (!filterStatus || !missingIndex) throw error;
          let recent = orders.orderBy("createdAt", "desc").limit(pageSize);
          if (last) recent = recent.startAfter(last);
          const scanned = await recent.get();
          return res.status(200).json({
            orders: scanned.docs.filter(doc => doc.data().status === rawStatus).map(formatOrderDoc),
            nextCursor: scanned.docs.length === pageSize ? scanned.docs.at(-1).id : null,
          });
        }
        if (bounceOnly) {
          const bounced = await Promise.all(page.docs.map(async order => {
            const history = await orders.doc(order.id).collection("mailEvents")
              .where("outlook.state", "==", "bounced").limit(1).select().get();
            return history.docs.length ? { orderId: order.id, orderCode: order.data().code } : null;
          }));
          return res.status(200).json({ bounced: bounced.filter(Boolean), scannedOrders: page.docs.length });
        }
        if (historyOnly) {
          const histories = await Promise.all(page.docs.map(async (order) => {
            const history = await orders.doc(order.id).collection("mailEvents").orderBy("createdAt", "desc").limit(50).get();
            return history.docs.map((event) => ({ id: `${order.id}/${event.id}`, orderId: order.id, orderCode: order.data().code, customerName: order.data().customer?.name || "", ...templateIdentity(event.data()), actor: event.data().actor || "", actorName: event.data().actorName || "", actorEmail: event.data().actorEmail || "", ...(typeof event.data().templateSubject === "string" && typeof event.data().templateText === "string" ? { templateSubject: event.data().templateSubject, templateText: event.data().templateText } : {}), subject: event.data().subject || "", text: event.data().text || "", recipient: event.data().recipient || "", outlook: event.data().outlook || null, state: event.data().state || "unknown", manual: event.data().manual === true, errorCode: event.data().errorCode || "", errorMessage: event.data().errorMessage || "", createdAt: millis(event.data().createdAt), updatedAt: millis(event.data().updatedAt) }));
          }));
          return res.status(200).json({ mails: await resolveMailActors(histories.flat(), lookupUser), scannedOrders: page.docs.length, nextCursor: page.docs.length === pageSize ? page.docs.at(-1).id : null });
        }
        return res.status(200).json({ orders: page.docs.map(formatOrderDoc), nextCursor: page.docs.length === 50 ? page.docs.at(-1).id : null });
      }
      const body = readBody(req, env, 40000);
      if (body.action === "confirmPayosWebhook") {
        const siteOrigin = new URL(env.NEWSLETTER_SITE_ORIGIN || "https://ororavn.com").origin;
        const webhookUrl = `${siteOrigin}/api/payos-webhook`;
        await confirmPayosWebhook({ webhookUrl, env, fetchImpl });
        return res.status(200).json({ ok: true, webhookUrl, message: `Đã đăng ký Webhook PayOS thành công (${webhookUrl}).` });
      }
      if (body.action === "savePromotion") {
        const ref = db.collection("promotions").doc(promotionCode(body.code));
        const rule = promotionRule(body);
        await db.runTransaction(async tx => {
          const existing = await tx.get(ref);
          if (existing.exists && !body.edit) throw Object.assign(new Error("Mã đã tồn tại. Chọn mã trong danh sách để sửa."),{status:409});
          tx.set(ref,rule,{merge:true});
        });
        return res.status(200).json({ok:true});
      }
      if (body.action === "deletePromotion") {
        const code = promotionCode(body.code);
        const ref = db.collection("promotions").doc(code);
        const existing = await ref.get();
        if (!existing.exists) return res.status(404).json({ message: "Không tìm thấy mã quà này." });
        const redemptions = await ref.collection("redemptions").get();
        for (let i = 0; i < redemptions.docs.length; i += 400) {
          await Promise.all(redemptions.docs.slice(i, i + 400).map((doc) => doc.ref.delete()));
        }
        await ref.delete();
        return res.status(200).json({ ok: true, message: `Đã xóa mã quà ${code}.` });
      }
      if (body.action === "checkReview") return res.status(200).json(await checkReview(db, "orders", body.ids, checkOutlook));
      if (body.action === "checkOrderOutlook") {
        if (!uuid(body.id) || !/^(confirmation-auto|payment-reminder|status-shipping|status-completed|status-cancelled|manual-[a-f0-9-]{36}|refund-[a-f0-9-]{36})$/i.test(body.eventId || "")) return res.status(400).json({ message: "Bản ghi gửi thư không hợp lệ." });
        const outlook = await syncOutlookStatus(orders.doc(body.id).collection("mailEvents").doc(body.eventId), checkOutlook);
        return res.status(200).json({ outlook });
      }
      if (body.action === "checkAllOrderOutlook") {
        const limit = Math.max(1, Math.min(30, Number.isInteger(body.limit) ? body.limit : 20));
        const recent = await orders.orderBy("createdAt", "desc").limit(limit).get();
        const tasks = [];
        const failed = [];
        const eventsByOrder = await Promise.all(
          recent.docs.map(async (orderDoc) => {
            const orderData = orderDoc.data();
            const evSnap = await orders.doc(orderDoc.id).collection("mailEvents").orderBy("createdAt", "desc").limit(3).get();
            return { orderDoc, orderData, events: evSnap.docs };
          }),
        );
        for (const { orderDoc, orderData, events } of eventsByOrder) {
          for (const evDoc of events) {
            const ev = evDoc.data();
            const derivedState = effectiveMailState(ev, clock());
            if (["failed", "stuck", "unknown"].includes(derivedState)) {
              failed.push({ orderId: orderDoc.id, orderCode: orderData.code || "", eventId: evDoc.id, recipient: ev.recipient || orderData.customer?.email || "", state: derivedState, errorMessage: ev.errorMessage || "" });
              continue;
            }
            if (ev.state === "sent" || ev.state === "accepted" || ev.trackingId || ev.internetMessageId) {
              tasks.push({ orderId: orderDoc.id, orderCode: orderData.code || "", eventId: evDoc.id, recipient: ev.recipient || orderData.customer?.email || "", ref: orders.doc(orderDoc.id).collection("mailEvents").doc(evDoc.id) });
            }
          }
        }
        const bounced = [];
        const delayed = [];
        const results = {};
        let ok = 0;
        let untracked = 0;
        const maxTasks = tasks.slice(0, 30);
        const batchOutlooks = await syncOutlookBatch(maxTasks, checkOutlook);
        maxTasks.forEach((task, index) => {
          const outlook = batchOutlooks[index];
          results[`${task.orderId}/${task.eventId}`] = outlook;
          if (outlook.state === "bounced") {
            bounced.push({ orderId: task.orderId, orderCode: task.orderCode, eventId: task.eventId, recipient: task.recipient, diagnosticCode: outlook.diagnosticCode || "", webLink: outlook.webLink || "" });
          } else if (outlook.state === "delayed") {
            delayed.push({ orderId: task.orderId, orderCode: task.orderCode, eventId: task.eventId, recipient: task.recipient, diagnosticCode: outlook.diagnosticCode || "" });
          } else if (outlook.state === "untracked" || outlook.state === "not_found") {
            untracked += 1;
          } else {
            ok += 1;
          }
        });
        const issueCount = bounced.length + delayed.length + failed.length;
        const checked = maxTasks.length + failed.length;
        const message = !checked
          ? `Chưa có thư nào trong ${recent.docs.length} đơn gần nhất để kiểm tra.`
          : issueCount > 0
            ? `Đã kiểm tra ${checked} thư (${recent.docs.length} đơn gần nhất): phát hiện ${bounced.length} thư trả lại, ${failed.length} thư lỗi gửi${delayed.length ? `, ${delayed.length} thư gửi chậm` : ""}.`
            : `Đã kiểm tra ${checked} thư (${recent.docs.length} đơn gần nhất): không phát hiện thư lỗi hay bị trả lại.`;
        return res.status(200).json({ checked, scannedOrders: recent.docs.length, ok, untracked, bounced, delayed, failed, results, checkedAt: new Date(clock()).toISOString(), message });
      }
      if (body.action === "sendOrderEmail") {
        if (!uuid(body.id) || !uuid(body.requestId)) return res.status(400).json({ message: "Yêu cầu gửi thư không hợp lệ." });
        const result = await sendOrderConfirmation({ db, orderId: body.id, sendMail, manual: true, requestId: body.requestId, confirmResend: body.confirmResend === true, recoverOnly: body.recoverOnly === true, ...mailActor(user), message: body.message, templateRef: body.templateRef });
        return res.status(200).json({ ...result, message: result.errorMessage || (result.state === "failed" ? "Gửi thư bị lỗi. Xem lịch sử của đơn hàng." : result.state === "unknown" ? "Chưa rõ kết quả gửi. Kiểm tra Microsoft trước khi gửi lại." : "Đã xử lý yêu cầu gửi thư cho đơn hàng.") });
      }
      if (body.action === "restockOrder") {
        if (!uuid(body.id)) throw Object.assign(new Error("Đơn không hợp lệ."), { status: 400 });
        const activity = await db.runTransaction(async (tx) => {
          const ref = orders.doc(body.id); const saved = await tx.get(ref); const order = saved.data();
          if (!saved.exists || order.status !== "cancelled") throw Object.assign(new Error("Chỉ hoàn kho cho đơn đã hủy và đã nhận lại hàng."), { status: 409 });
          if (order.inventory?.state === "restocked") return;
          if (order.inventory?.state !== "deducted") throw Object.assign(new Error("Đơn này chưa có lần trừ kho để hoàn lại."), { status: 409 });
          const returnEntries = Array.isArray(order.inventory.items) && order.inventory.items.length
            ? order.inventory.items.map((item) => [item.productId, item.quantity])
            : [[order.inventory.productId, order.inventory.quantity]];
          const stockRefs = returnEntries.map(([productId]) => db.collection("inventory").doc(productId));
          const stockSnaps = typeof tx.getAll === "function" ? await tx.getAll(...stockRefs) : await Promise.all(stockRefs.map((r) => tx.get(r)));
          const now = new Date(clock());
          let totalReturned = 0;
          for (let i = 0; i < returnEntries.length; i++) {
            const [productId, qty] = returnEntries[i];
            const stock = stockSnaps[i]?.data();
            if (!stock || !Number.isSafeInteger(stock.quantity) || stock.quantity < 0 || stock.quantity + qty > 1_000_000_000) throw Object.assign(new Error("Kiểm tra số tồn kho hiện tại trước khi hoàn hàng."), { status: 409 });
            tx.set(stockRefs[i], { quantity: stock.quantity + qty, version: (stock.version || 0) + 1, updatedAt: now, updatedBy: user.uid }, { merge: true });
            tx.set(db.collection("inventoryMovements").doc(returnEntries.length === 1 ? `return-${body.id}` : `return-${body.id}-${productId}`), { type: "order_return", productId, orderId: body.id, change: qty, before: stock.quantity, after: stock.quantity + qty, createdAt: now, actor: user.uid });
            totalReturned += qty;
          }
          const nextInventory = { ...order.inventory, state: "restocked", restockedAt: now };
          tx.set(ref, { inventory: nextInventory, updatedAt: now, updatedBy: user.uid }, { merge: true });
          return recordOrderActivity(tx, ref, { before: order, after: { ...order, inventory: nextInventory }, user, createdAt: now, action: "stock_returned", quantity: totalReturned });
        });
        return res.status(200).json({ activity: activity || null, message: "Đã ghi nhận nhận lại hàng và hoàn kho." });
      }
      if (body.action === "moderateReview") {
        if (typeof body.id !== "string" || !/^[a-f0-9-]{36}__[a-zA-Z0-9_-]{1,150}$/.test(body.id) || !REVIEW_STATUSES.includes(body.status)) {
          return res.status(400).json({ message: "Đánh giá hoặc trạng thái không hợp lệ." });
        }
        const ref = db.collection("productReviews").doc(body.id);
        const reply = typeof body.reply === "string" ? body.reply.trim().slice(0, 600) : undefined;
        const result = await db.runTransaction(async (tx) => {
          const snap = await tx.get(ref);
          if (!snap.exists) throw Object.assign(new Error("Không tìm thấy đánh giá."), { status: 404 });
          const at = new Date(clock());
          const patch = { status: body.status, moderatedAt: at, moderatedBy: user.uid, ...mailActor(user), updatedAt: at, ...(body.status === "approved" && !snap.data().approvedAt ? { approvedAt: at } : {}), ...(reply !== undefined ? { reply } : {}) };
          tx.set(ref, patch, { merge: true });
          return { ...snap.data(), ...patch };
        });
        const label = { approved: "Đã duyệt — đánh giá hiện trên trang sản phẩm sau ít phút.", rejected: "Đã từ chối — đánh giá không hiển thị.", pending: "Đã chuyển về chờ duyệt." }[body.status];
        return res.status(200).json({ review: { id: body.id, ...result, createdAt: millis(result.createdAt), moderatedAt: millis(result.moderatedAt), approvedAt: millis(result.approvedAt), updatedAt: millis(result.updatedAt) }, message: label });
      }
      if (body.action === "refundOrder") {
        const amount = body.amount;
        const method = typeof body.method === "string" && Object.hasOwn(REFUND_METHODS, body.method) ? body.method : "";
        const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) : "";
        const reference = typeof body.reference === "string" ? body.reference.trim().slice(0, 120) : "";
        if (!uuid(body.id) || !uuid(body.requestId) || !Number.isSafeInteger(amount) || amount <= 0 || !method) {
          return res.status(400).json({ message: "Nhập số tiền hoàn (số nguyên dương) và chọn cách hoàn tiền." });
        }
        const ref = orders.doc(body.id);
        const outcome = await db.runTransaction(async (tx) => {
          const snap = await tx.get(ref);
          if (!snap.exists) throw Object.assign(new Error("Không tìm thấy đơn hàng."), { status: 404 });
          const cur = snap.data();
          const refunds = Array.isArray(cur.refunds) ? cur.refunds : [];
          // Bấm lặp do mạng chậm: cùng requestId thì trả lại kết quả cũ, không hoàn hai lần.
          const repeated = refunds.find((item) => item.id === body.requestId);
          if (repeated) return { repeated: true, refund: repeated, order: cur };
          if (cur.paymentStatus !== "paid") throw Object.assign(new Error(cur.paymentStatus === "refunded" ? "Đơn đã được hoàn đủ tiền." : "Chỉ hoàn tiền cho đơn đã thanh toán."), { status: 409 });
          if (!Number.isSafeInteger(cur.totalAmount) || cur.totalAmount <= 0) throw Object.assign(new Error("Đơn chưa chốt tổng tiền nên chưa thể hoàn tiền."), { status: 409 });
          const already = Number.isSafeInteger(cur.refundedAmount) ? cur.refundedAmount : 0;
          const remaining = cur.totalAmount - already;
          if (amount > remaining) throw Object.assign(new Error(`Số tiền hoàn vượt số còn lại có thể hoàn (${remaining.toLocaleString("vi-VN")} đ).`), { status: 409 });
          const at = new Date(clock());
          const refund = { id: body.requestId, amount, method, reference, note, at, by: user.uid, ...mailActor(user) };
          const refundedAmount = already + amount;
          const full = refundedAmount >= cur.totalAmount;
          const patch = { refunds: [...refunds, refund], refundedAmount, ...(full ? { paymentStatus: "refunded" } : {}), updatedAt: at };
          const transition = await applyOrderTransition(tx, db, ref, cur, patch, user, env, {
            activity: { action: "refunded", details: { refundAmount: amount, refundedAmount, method, reference, note, full } },
          });
          const notify = body.notifyCustomer === true && validOrderEmail(cur.customer?.email);
          if (notify) {
            tx.set(ref.collection("mailEvents").doc("refund-" + body.requestId), {
              type: "orderRefund", recipient: cur.customer.email, manual: false, state: "queued", createdAt: at, updatedAt: at,
            });
          }
          return { refund, order: { ...cur, ...patch }, activity: transition.activity, notify };
        });
        let mailState = null;
        if (outcome.notify) {
          const rules = await loadOrderMailRules(db);
          if (shouldSendOrderMail(rules, "refunded", { paymentMethod: outcome.order.paymentMethod })) {
            try { mailState = await deliverStatusMail({ db, orderRef: ref, status: "refunded", eventId: "refund-" + body.requestId, sendMail, env }); }
            catch { mailState = "unknown"; }
          }
        }
        const done = outcome.order.paymentStatus === "refunded" ? "Đã hoàn đủ tiền cho đơn." : `Đã ghi nhận hoàn ${outcome.refund.amount.toLocaleString("vi-VN")} đ.`;
        return res.status(200).json({
          refund: { ...outcome.refund, at: millis(outcome.refund.at) },
          refundedAmount: outcome.order.refundedAmount, paymentStatus: outcome.order.paymentStatus,
          activity: outcome.activity || null, mailState,
          message: done + (mailState === "accepted" ? " Đã gửi email thông báo cho khách." : mailState === "failed" ? " Gửi email cho khách thất bại, kiểm tra lịch sử thư." : mailState === "unknown" ? " Chưa xác nhận được kết quả gửi email." : ""),
        });
      }
      if (body.action === "updateOrderMeta") {
        if (!uuid(body.id)) return res.status(400).json({ message: "Đơn hàng không hợp lệ." });
        const internalNote = typeof body.internalNote === "string" ? body.internalNote.trim().slice(0, 1000) : "";
        const trackingCode = typeof body.trackingCode === "string" ? body.trackingCode.trim().slice(0, 120) : "";
        const ref = orders.doc(body.id);
        const snap = await ref.get();
        if (!snap.exists) return res.status(404).json({ message: "Không tìm thấy đơn hàng." });
        const updatedAt = new Date(clock());
        await ref.set({ internalNote, trackingCode, updatedAt, updatedBy: user.uid }, { merge: true });
        return res.status(200).json({ internalNote, trackingCode, message: "Đã lưu mã vận đơn và ghi chú nội bộ." });
      }
      if (!uuid(body.id) || (body.status !== undefined ? !ORDER_STATUSES.includes(body.status) : !["unpaid", "paid"].includes(body.paymentStatus))) return res.status(400).json({ message: "Đơn hàng hoặc trạng thái không hợp lệ." });
      const orderMailRules = await loadOrderMailRules(db);
      const result = await db.runTransaction(async (tx) => {
        const ref = orders.doc(body.id); const current = await tx.get(ref);
        if (!current.exists) throw Object.assign(new Error("Không tìm thấy đơn hàng."), { status: 404 });
        const cur = current.data();
        if (cur.status === "cancelled" && body.paymentStatus !== undefined && body.paymentStatus !== cur.paymentStatus) {
          throw Object.assign(new Error("Đơn đã hủy không thể cập nhật trạng thái thanh toán."), { status: 409 });
        }
        if (body.status !== undefined && body.status !== cur.status) {
          if (cur.status === "cancelled") throw Object.assign(new Error("Đơn đã hủy không mở lại. Tạo đơn mới để số lượng và lịch sử kho được ghi nhận đúng."), { status: 409 });
          if (!NEXT_ORDER_STATUSES[cur.status]?.includes(body.status)) throw Object.assign(new Error("Không thể chuyển sang trạng thái này từ trạng thái hiện tại."), { status: 409 });
        }
        if (body.status === undefined) {
          if (cur.status === "cancelled") throw Object.assign(new Error("Đơn đã hủy không thể cập nhật trạng thái thanh toán."), { status: 409 });
          if (body.paymentStatus === "unpaid") {
            if (cur.status === "completed") throw Object.assign(new Error("Đơn đã hoàn tất không thể bỏ đánh dấu đã thanh toán."), { status: 409 });
            if (cur.inventory?.state === "deducted") throw Object.assign(new Error("Đơn đã trừ kho không thể bỏ đánh dấu đã thanh toán. Nếu khách trả hàng, hãy hủy đơn và hoàn kho."), { status: 409 });
          }
        }
        const nextStatus = body.status ?? cur.status;
        const nextPaymentStatus = body.status === "completed" ? "paid" : body.status !== undefined ? cur.paymentStatus : body.paymentStatus;
        const metaPatch = {};
        if (typeof body.trackingCode === "string") metaPatch.trackingCode = body.trackingCode.trim().slice(0, 120);
        if (typeof body.internalNote === "string") metaPatch.internalNote = body.internalNote.trim().slice(0, 1000);
        const patch = { status: nextStatus, paymentStatus: nextPaymentStatus, ...metaPatch, updatedAt: new Date(clock()), ...(nextStatus === "completed" && cur.status !== "completed" ? { completedAt: new Date(clock()) } : {}) };
        const transition = await applyOrderTransition(tx, db, ref, cur, patch, user, env);
        const stageForStatus = body.status === "shipping" ? "shipping" : body.status === "completed" ? "delivered" : body.status === "cancelled" ? "cancelled" : "";
        const notifyStatus = Boolean(stageForStatus) && cur.status !== body.status && shouldSendOrderMail(orderMailRules, stageForStatus, { paymentMethod: cur.paymentMethod, manualOptIn: body.notifyCustomer === true });
        const missingEmail = notifyStatus && !validOrderEmail(cur.customer?.email);
        if (notifyStatus && !missingEmail) {
          tx.set(ref.collection("mailEvents").doc("status-" + body.status), {
            type:"orderStatus", orderStatus:body.status, recipient:cur.customer.email, manual:false,
            state:"queued", createdAt:patch.updatedAt, updatedAt:patch.updatedAt,
          });
        }
        const notifyConfirmed = body.status === "confirmed" && cur.status !== "confirmed" && shouldSendOrderMail(orderMailRules, "received", { paymentMethod: cur.paymentMethod, isPayosPending: false, trigger: "on_confirmed" }) && validOrderEmail(cur.customer?.email);
        const notifyPaidConfirmation = cur.paymentStatus !== "paid" && nextPaymentStatus === "paid" && ["awaiting_payment", "skipped"].includes(cur.confirmationMail?.state) && shouldSendOrderMail(orderMailRules, "payment_confirmed", { paymentMethod: cur.paymentMethod }) && validOrderEmail(cur.customer?.email);
        return { ...transition, ...metaPatch, notifyStatus, missingEmail, notifyPaidConfirmation, notifyConfirmed };
      });
      const { notifyStatus, missingEmail, notifyPaidConfirmation, notifyConfirmed, ...updated } = result;
      let mailState = null;
      if (notifyConfirmed && sendMail) {
        try { const outcome = await sendOrderConfirmation({ db, orderId: body.id, sendMail, env }); mailState = outcome?.state || mailState; }
        catch { mailState = "unknown"; }
      }
      if (notifyPaidConfirmation && sendMail) {
        try { const outcome = await sendPaymentConfirmedMail({ db, orderId: body.id, sendMail, env }); mailState = outcome?.state || mailState; }
        catch { mailState = "unknown"; }
      }
      if (notifyStatus && !missingEmail) {
        try { mailState = await deliverStatusMail({ db, orderRef:orders.doc(body.id), status:body.status, sendMail, env }); }
        catch { mailState = "unknown"; }
      }
      let message = body.status === "completed"
        ? "Đã hoàn tất đơn hàng và ghi nhận đã thanh toán."
        : body.status === "cancelled"
          ? "Đã hủy đơn hàng."
          : "Đã cập nhật trạng thái đơn hàng.";
      if (missingEmail) message += " Chưa gửi thư vì đơn thiếu email hợp lệ.";
      if (mailState === "accepted") message += " Dịch vụ email đã tiếp nhận thư gửi khách.";
      if (mailState === "failed") message += " Gửi thư cho khách thất bại. Kiểm tra lịch sử thư.";
      if (mailState === "unknown") message += " Chưa xác nhận được kết quả gửi thư. Kiểm tra lịch sử thư trước khi gửi lại.";
      return res.status(200).json({ ...updated, mailState, message });
    } catch (error) { if (OUTLOOK_ERROR_MESSAGES[error.message]) return res.status(503).json({ code: error.message, message: OUTLOOK_ERROR_MESSAGES[error.message] }); return res.status(error.status || 503).json({ message: error.message === "template_changed" ? "Mẫu đã được sửa hoặc xóa. Chọn lại mẫu hiện tại hoặc soạn nội dung riêng." : error.status ? error.message : "Không tải hoặc cập nhật được đơn hàng." }); }
  };
}
