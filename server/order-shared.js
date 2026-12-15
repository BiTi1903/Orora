// Hàm dùng chung cho đơn hàng: đọc body request, tính doanh thu, trả lại khuyến mãi, chuyển trạng thái đơn trong transaction.
import { queueZaloEvents } from "./zalo-orders.js";
import { recordOrderActivity } from "./order-activity.js";
import { settleOrderInventory } from "./inventory.js";
import { analyticsDay } from "../src/lib/analytics.js";
import { sha256 as hash, millis } from "./values.js";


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
export function readBody(req, env, maxBytes = 8000) {
  const expected = new URL(env.NEWSLETTER_SITE_ORIGIN || "https://ororavn.com").origin;
  if (req.headers.origin !== expected) throw Object.assign(new Error("Vui lòng đặt hàng trực tiếp trên website."), { status: 403 });
  if (!String(req.headers["content-type"] || "").startsWith("application/json")) throw Object.assign(new Error("Chỉ nhận dữ liệu JSON."), { status: 415 });
  if (Number(req.headers["content-length"] || 0) > maxBytes) throw Object.assign(new Error("Nội dung quá dài."), { status: 413 });
  let body;
  try { body = typeof req.body === "string" ? JSON.parse(req.body) : req.body; } catch { throw Object.assign(new Error("Dữ liệu không hợp lệ."), { status: 400 }); }
  if (!body || Buffer.byteLength(JSON.stringify(body)) > maxBytes) throw Object.assign(new Error("Dữ liệu không hợp lệ."), { status: 400 });
  return body;
}
export function readWebhookBody(req, maxBytes = 16000) {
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
export function canonicalPromoMailbox(email) {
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
  if (!promoSnap?.exists || (promoSnap.data().generation || null) !== (current.promotionGeneration || null)) {
    return { promoPatch: { promotionReleased: true }, writePromotionRelease() {} };
  }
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
export async function applyOrderTransition(tx, db, ref, current, changes, actor, env, { deferStockShortage = false, activity: activityOptions = {} } = {}) {
  const status = changes.status ?? current.status;
  const paymentStatus = changes.paymentStatus ?? current.paymentStatus;
  if (current.paymentStatus === "refunded" && paymentStatus !== "refunded") {
    throw Object.assign(new Error("Đơn đã hoàn đủ tiền không thể đổi trạng thái thanh toán."), { status: 409 });
  }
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
  if (status === "cancelled" || status === "completed" || status === "shipping" || paymentStatus === "refunded") {
    if (current.slipReadyAt) patch.slipReadyAt = null;
  } else if (!current.slipDispatchedAt && !current.slipClaimId && !stockShortage && paymentStatus === "paid"
    && (current.paymentStatus !== "paid" || current.inventory?.state === "pending_stock")) {
    patch.slipReadyAt = changes.updatedAt;
  }
  if (paymentStatus === "paid" && current.paymentReview) {
    patch.paymentReview = null;
    // Keep actual webhook exceptions for accounting. Only clear the temporary status check.
    if (!changes.payos?.exception && current.payos?.exception?.source === "status_check" && !current.payos.exception.reference) {
      patch.payos = { ...(changes.payos || current.payos), exception: null };
    }
  }
  // Only resolve the inventory warning. Its immutable paymentExceptions event stays on file.
  if (current.payos?.exception?.type === "inventory_shortage" &&
      ["deducted", "released", "restocked"].includes(stockPatch.inventory?.state)) {
    const payos = patch.payos || current.payos;
    patch.payos = { ...payos, exception: payos.excessAmount > 0
      ? {type:"overpaid", amount:payos.paidAmount, difference:payos.excessAmount, reference:payos.reference, at:changes.updatedAt}
      : null };
  }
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
