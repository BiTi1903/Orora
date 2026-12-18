// Only a final, known zero balance can bypass collection. Pending quotes remain payable.
export function noPaymentDue(order) {
  return order?.totalAmount === 0 && !order.paymentReview &&
    order.payos?.exception?.type !== "underpaid" && order.paymentStatus !== "refunded";
}

export function requiresPrepayment(order) {
  return !noPaymentDue(order) && (order.paymentMethod === "bank_transfer" || order.payos?.exception?.type === "underpaid") &&
    order.paymentStatus !== "paid";
}

export function needsReconciliation(order) {
  if (order?.paymentReview || order?.payos?.excessAmount > 0) return true;
  const exception = order?.payos?.exception;
  if (!exception) return false;
  // Older orders may still carry the shortage event after stock was settled.
  return exception.type !== "inventory_shortage" ||
    !["deducted", "released", "restocked"].includes(order.inventory?.state);
}

// Shared by the receipt and order lookup. Unknown payment states must not invite a second transfer.
export function canRequestTransfer(order) {
  if (noPaymentDue(order)) return false;
  const {paymentMethod, paymentStatus = "unpaid", status, paymentReview} = order;
  return paymentMethod === "bank_transfer" && paymentStatus === "unpaid" &&
    status !== "cancelled" && !paymentReview;
}
