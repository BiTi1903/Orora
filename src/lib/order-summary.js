import { PAYMENT_LABELS } from "./commerce.js";

export const REFUND_METHODS = { bank_transfer: "Chuyển khoản lại cho khách", payos: "Hoàn qua PayOS", cash: "Tiền mặt", other: "Cách khác" };

export function orderPaymentLabel(order) {
  if (order.paymentStatus === "refunded") return "Đã hoàn tiền";
  if (order.paymentStatus === "paid" && order.refundedAmount > 0) return "Đã thanh toán · hoàn một phần";
  if (order.totalAmount === 0) return "Không cần thanh toán";
  if (order.paymentStatus === "paid") return "Đã thanh toán";
  return order.paymentMethod === "cod" ? PAYMENT_LABELS.cod : "Chưa thanh toán";
}
