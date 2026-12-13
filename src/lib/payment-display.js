// Shared by the receipt and order lookup. Unknown payment states must not invite a second transfer.
export function canRequestTransfer({paymentMethod, paymentStatus = "unpaid", status, paymentReview}) {
  return paymentMethod === "bank_transfer" && paymentStatus === "unpaid" &&
    status !== "cancelled" && !paymentReview;
}
