import { reviewRecord, reviewCollection } from "./mail-review.js";
import { PAYMENT_LABELS, formatVnd } from "../src/lib/commerce.js";
import { orderProductName } from "../src/lib/product-options.js";

function formatStoreOrderSummary(order) {
  if (!order || typeof order !== "object") return "";
  const lines = [];
  if (order.customer?.name || order.customer?.phone) {
    lines.push(`Khách hàng: ${[order.customer?.name, order.customer?.phone].filter(Boolean).join(" · ")}`);
  }
  const itemsText = Array.isArray(order.items) && order.items.length > 1
    ? order.items.map((it) => `${orderProductName(it)} × ${it.quantity}`).join("; ")
    : `${orderProductName(order.product || {})} × ${order.quantity || 1}`;
  if (itemsText.trim()) lines.push(`Sản phẩm: ${itemsText}`);
  const totalText = order.totalAmount != null ? formatVnd(order.totalAmount) : order.subtotal != null ? `${formatVnd(order.subtotal)} (chưa chốt phí ship)` : "Cần báo giá";
  lines.push(`Tổng tiền: ${totalText}`);
  const methodLabel = PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod || "";
  const paidLabel = order.paymentStatus === "paid" ? "Đã thanh toán" : "Chưa thanh toán";
  if (methodLabel) lines.push(`Thanh toán: ${methodLabel} (${paidLabel})`);
  return lines.length ? `\n\n${lines.join("\n")}` : "";
}

export function createStoreNotifier(sendMail, env = process.env) {
  return async function notifyStore(ref, { code, email, order, event = "created" }) {
    const recipient = env.STORE_NOTIFICATION_EMAIL || env.MS_SENDER_EMAIL || "sales@ororavn.com";
    let tracking;
    let state = "accepted";
    const isPaidEvent = Boolean(code && event === "paid");
    try {
      const page = code ? "/admin/orders" : "/admin/newsletter";
      const link = new URL(page, env.NEWSLETTER_SITE_ORIGIN || "https://ororavn.com").href;
      const methodTag = order?.paymentMethod === "cod" ? " (COD)" : order?.paymentMethod === "bank_transfer" ? " (CK)" : "";
      const subject = isPaidEvent
        ? `ORORA · Đã nhận thanh toán đơn ${code}`
        : code
          ? `ORORA · Đơn hàng mới ${code}${methodTag}`
          : "ORORA · Có đăng ký nhận tin mới";
      const lead = isPaidEvent
        ? `Đơn hàng ${code} đã được khách thanh toán thành công qua PayOS. Bạn có thể đóng gói và bàn giao vận chuyển.`
        : code
          ? `Cửa hàng vừa nhận đơn ${code}.`
          : `Khách vừa đăng ký nhận tin bằng email ${email}.`;
      tracking = await sendMail(recipient, {
        subject,
        text: `${lead}${formatStoreOrderSummary(order)}\n\nMở trang quản trị: ${link}`,
      });
    } catch (error) {
      tracking = error.mailTracking;
      state = "unconfirmed";
      console.error("Store notification: mail delivery unconfirmed");
    }
    try {
      const record = reviewRecord("store", recipient, state, tracking, ref.path, code);
      const batch = ref.firestore.batch();
      const reviewDocId = (isPaidEvent ? "store-paid-" : "store-") + ref.id;
      batch.set(ref.firestore.collection(reviewCollection(code ? "orders" : "newsletter")).doc(reviewDocId), record);
      batch.update(ref, {
        [isPaidEvent ? "storePaidNotification" : "storeNotification"]: { state, updatedAt: record.createdAt, trackingId: record.trackingId || "" },
      });
      await batch.commit();
    } catch {
      console.error("Store notification: could not record mail outcome");
    }
  };
}
