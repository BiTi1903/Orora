import { toCss } from "./typography.js";

// Chữ mặc định trên trang /chinh-sach. Admin › Cam kết & chính sách sửa được từng dòng (policyPageContent).
export const POLICY_PAGE_COPY = Object.freeze({
  eyebrow: "ORORA · CHÍNH SÁCH & BẢO MẬT",
  heading: "Điều khoản, Chính sách đổi trả & Bảo mật",
  lead: "ORORA cam kết minh bạch thông tin sản phẩm, phí giao hàng và bảo mật dữ liệu khách hàng trong suốt quá trình đặt hàng và chăm sóc sau bán.",
  commitmentsHeading: "Cam kết từ ORORA",
  returnsHeading: "1. Chính sách kiểm hàng & đổi trả",
  paymentHeading: "2. Đặt hàng, thanh toán & vận chuyển",
  privacyHeading: "3. Chính sách bảo mật thông tin",
  qrNote: "Mã QR chuyển khoản được tạo trên thiết bị từ thông tin tài khoản nhận, số tiền và nội dung thanh toán.",
  contactHeading: "Liên hệ hỗ trợ",
  tocLabel: "Nội dung chính",
});

/** Dòng chữ đã lưu; ô tiêu đề để trống dùng mặc định. Dòng nhỏ, đoạn giới thiệu, ghi chú QR lưu "" nghĩa là ẩn. */
const HIDEABLE = new Set(["eyebrow", "lead", "qrNote", "tocLabel"]);
export function policyCopy(content = {}) {
  const c = content && typeof content === "object" ? content : {};
  const out = {};
  for (const [key, fallback] of Object.entries(POLICY_PAGE_COPY)) {
    const value = c[key];
    out[key] = typeof value === "string" && (value.trim() || HIDEABLE.has(key)) ? value : fallback;
  }
  return out;
}

const px = (value, min, max) => (value === "" || value == null || !Number.isFinite(Number(value)) ? undefined : `${Math.max(min, Math.min(max, Number(value)))}px`);
const clean = (style) => Object.fromEntries(Object.entries(style).filter(([, value]) => value !== undefined && value !== ""));

/** Khung thẻ trên trang /chinh-sach (policyPageContent.frame). */
export function policyFrameStyle(content = {}) {
  const f = content?.frame || {};
  return clean({
    "--policy-card-bg": f.background,
    "--policy-card-border": f.borderColor,
    "--policy-card-radius": px(f.radius, 0, 40),
    "--policy-card-padding": px(f.padding, 10, 48),
    "--policy-contact-bg": f.contactBackground,
    "--policy-accent": f.accent,
    "--policy-hero-bg": f.heroBackground,
    "--policy-icon-bg": f.iconBackground,
  });
}

/** Khung cam kết cạnh nút mua (policyPageContent.assurance). */
export function assuranceFrameStyle(content = {}) {
  const a = content?.assurance || {};
  return clean({
    "--assurance-bg": a.background,
    "--assurance-border": a.borderColor,
    "--assurance-radius": px(a.radius, 0, 40),
    "--assurance-icon": a.iconColor,
    "--assurance-padding": px(a.padding, 0, 40),
  });
}

export const policyTextStyle = (content, key) => toCss(content?.styles?.[key], { responsive: true });
