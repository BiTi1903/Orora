// Cài đặt con trỏ "Xem" và nút hút theo chuột (navStyles.surfaces), dùng chung cho trang thật và xem trước Admin.
const bounded = (value, fallback, min, max) => {
  const number = value == null || value === "" ? fallback : Number(value);
  return Math.max(min, Math.min(max, Number.isFinite(number) ? number : fallback));
};

// Nút chính hơi "hút" theo chuột (Admin › Con trỏ và nút hút theo chuột).
export const MAGNETIC_SELECTOR = ".hero-btn, .purchase-cta-cart, .purchase-cta-buy, .product-desktop-sticky-cta button, .cart-checkout-btn, .order-submit, [data-magnetic]";

export function cursorLabelSettings(settings = {}) {
  const size = bounded(settings.cursorLabelSize, 72, 44, 120);
  return {
    label: settings.cursorLabel !== false,
    magnetic: settings.magnetic !== false,
    strength: bounded(settings.magneticStrength, 6, 2, 16),
    text: String(settings.cursorLabelText ?? "").trim() || "Xem",
    size,
    style: {
      "--cursor-label-size": `${size}px`,
      ...(settings.cursorLabelBackground ? { "--cursor-label-bg": settings.cursorLabelBackground } : {}),
    },
  };
}
