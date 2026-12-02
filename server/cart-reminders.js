// Nhắc giỏ hàng bỏ dở: lưu nháp khi khách đã nhập email ở form đặt hàng nhưng chưa đặt,
// gửi đúng 1 email sau N giờ nếu khách vẫn chưa đặt đơn (theo phiên hoặc theo email).
import { createHash } from "node:crypto";

export const CART_REMINDER_DEFAULTS = Object.freeze({ enabled: true, delayHours: 2 });
const HOUR = 3600000;
const validId = (value) => typeof value === "string" && /^[a-zA-Z0-9_-]{1,150}$/.test(value);

export function cartReminderSettings(home = {}) {
  const raw = home?.cartReminders || {};
  const hours = Number(raw.delayHours);
  return { enabled: raw.enabled !== false, delayHours: Number.isInteger(hours) && hours >= 1 && hours <= 72 ? hours : CART_REMINDER_DEFAULTS.delayHours };
}

export function cleanDraftItems(items) {
  if (!Array.isArray(items)) return [];
  const seen = new Map();
  for (const item of items.slice(0, 50)) {
    if (!item || !validId(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) continue;
    const variantId = typeof item.variantId === "string" && validId(item.variantId) ? item.variantId : "";
    const key = `${item.productId}~${variantId}`;
    seen.set(key, { productId: item.productId, variantId, quantity: Math.min(20, (seen.get(key)?.quantity || 0) + item.quantity) });
  }
  return [...seen.values()];
}

// Link khôi phục giỏ: ?cart=id~variant~qty,... (không chứa dữ liệu cá nhân).
export function cartRestoreUrl(origin, items) {
  const url = new URL("/", origin);
  url.searchParams.set("cart", items.map((item) => `${item.productId}~${item.variantId || ""}~${item.quantity}`).join(","));
  url.searchParams.set("utm_source", "email");
  url.searchParams.set("utm_campaign", "cart_reminder");
  return url.href;
}

export const subscriberId = (email) => createHash("sha256").update(email).digest("hex");
export { HOUR };
