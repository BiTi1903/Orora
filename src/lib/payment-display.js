export function needsReconciliation(order) {
  if (order?.paymentReview) return true;
  const exception = order?.payos?.exception;
  if (!exception) return false;
  // Older orders may still carry the shortage event after stock was settled.
  return exception.type !== "inventory_shortage" ||
    !["deducted", "released", "restocked"].includes(order.inventory?.state);
}

// Shared by the receipt and order lookup. Unknown payment states must not invite a second transfer.
export function canRequestTransfer({paymentMethod, paymentStatus = "unpaid", status, paymentReview}) {
  return paymentMethod === "bank_transfer" && paymentStatus === "unpaid" &&
    status !== "cancelled" && !paymentReview;
}
