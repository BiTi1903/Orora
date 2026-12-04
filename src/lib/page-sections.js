// Register every public home block here so Visual Builder always exposes its visibility switch.
// settingsKey binds newer blocks to the same enabled flag used by their content editor.
export const PAGE_SECTION_GROUPS = [
  { key: "theme", label: "Thiết kế chung" },
  { key: "home", label: "Trang chủ" },
  { key: "product", label: "Trang sản phẩm" },
  { key: "commerce", label: "Giỏ hàng · Đặt hàng · Chính sách" },
];

export const PAGE_SECTIONS = [
  { key: "theme", group: "theme", label: "Thiết kế toàn trang", icon: "◐", hideVisibilityToggle: true },

  /* Trang chủ — đúng thứ tự hiển thị từ trên xuống dưới */
  { key: "navbar", group: "home", label: "Navbar", icon: "≡" },
  { key: "hero", group: "home", label: "Hero", icon: "✦" },
  { key: "ticker", group: "home", label: "Dải chữ chạy", icon: "↔" },
  { key: "about", group: "home", label: "Câu chuyện", icon: "♡" },
  { key: "productneeds", group: "home", label: "Chọn theo nhu cầu", icon: "◇", settingsKey: "productNeeds" },
  { key: "collection", group: "home", label: "Sản phẩm", icon: "◇" },
  { key: "lookbook", group: "home", label: "Lookbook Video", icon: "▶", settingsKey: "lookbook" },
  { key: "philosophy", group: "home", label: "Triết lý", icon: "✦" },
  { key: "features", group: "home", label: "Nâng cấp BT", icon: "✧" },
  { key: "reviews", group: "home", label: "Cảm nhận", icon: "❝" },
  { key: "newsletter", group: "home", label: "Nhận tin", icon: "✉" },
  { key: "footer", group: "home", label: "Footer", icon: "⌄" },

  /* Trang sản phẩm */
  { key: "productdetail", group: "product", label: "Chi tiết SP", icon: "▣" },
  { key: "productfaq", group: "product", label: "FAQ sản phẩm", icon: "?", settingsKey: "productFaq" },
  { key: "productcare", group: "product", label: "Cách chăm sóc", icon: "♡", settingsKey: "productCareGuide" },
  { key: "productslogan", group: "product", label: "Slogan sản phẩm", icon: "✦", settingsKey: "productSlogan" },
  {
    key: "categories",
    group: "product",
    visibilityHint: "Bật hoặc tắt bộ chọn danh mục ở danh sách sản phẩm.",
    label: "Danh mục sản phẩm",
    icon: "▤",
  },

  /* Giỏ hàng · Đặt hàng · Chính sách */
  { key: "cartform", group: "commerce", label: "Form giỏ hàng", icon: "🛒", hideVisibilityToggle: true },
  { key: "orderform", group: "commerce", label: "Form đặt hàng", icon: "📝", hideVisibilityToggle: true },
  { key: "ordersuccess", group: "commerce", label: "Form đã đặt hàng", icon: "✓", hideVisibilityToggle: true },
  {
    key: "policies",
    group: "commerce",
    visibilityHint: "Bật hoặc tắt cam kết cạnh nút mua. Trang chính sách vẫn mở được.",
    label: "Cam kết & chính sách",
    icon: "✓",
  },
  {
    key: "shoplinks",
    group: "commerce",
    visibilityHint: "Bật hoặc tắt nút mua qua TikTok và Facebook. Checkout vẫn hoạt động.",
    label: "Kênh mua & thanh toán",
    icon: "🔗",
  },
  {
    key: "ordertracking",
    group: "commerce",
    visibilityHint: "Bật hoặc tắt form tra cứu đơn công khai.",
    label: "Tra cứu đơn hàng",
    icon: "⌕",
  },
];

export function sectionIsEnabled(settings, key) {
  const field = PAGE_SECTIONS.find(section => section.key === key)?.settingsKey;
  return field ? settings?.[field]?.enabled !== false : settings?.sectionVisibility?.[key] !== false;
}
