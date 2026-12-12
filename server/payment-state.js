import { millis } from "./values.js";

export function unpaidOrderSettings(home) {
  const raw = home?.productDetailStyles?.purchaseOptions || {};
  const minutes = Number(raw.unpaidCancelMinutes);
  return { autoCancel: raw.unpaidAutoCancel !== false, minutes: Number.isInteger(minutes) && minutes >= 15 && minutes <= 1440 ? minutes : 60 };
}

// Older PayOS orders predate paymentLinkState. A reserved code alone does not
// make a pending or manual transfer eligible for automatic cancellation.
export function automaticLink(order) {
  return order.unpaidAutoCancel === true && !!order.payos?.orderCode &&
    (!order.paymentLinkState || order.paymentLinkState === "ready");
}

export function paymentReview(order) {
  if (order.status === "cancelled" || ["paid", "refunded"].includes(order.paymentStatus)) return null;
  return order.payos?.exception?.type === "underpaid" ? "underpaid" : order.paymentReview || null;
}

export function canRemind(order, settings, time) {
  const created = millis(order.createdAt);
  const expires = settings.autoCancel && automaticLink(order) && order.status === "new"
    ? created + settings.minutes * 60000 : Infinity;
  return order.paymentMethod === "bank_transfer" && order.paymentStatus === "unpaid" &&
    order.status !== "cancelled" && !order.paymentReminderSentAt && !paymentReview(order) &&
    !["pending", "manual"].includes(order.paymentLinkState) && created >= time - 86400000 &&
    time < expires && millis(order.paymentReminderDueAt) > 0 && millis(order.paymentReminderDueAt) <= time;
}
