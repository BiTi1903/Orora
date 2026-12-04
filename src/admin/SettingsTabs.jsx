// Khu "Cài đặt" (giống Shopify): mọi thiết lập của cửa hàng ở một chỗ.
const SETTINGS_TABS = [
  ["settings", "Tất cả cài đặt"],
  ["payments", "Thanh toán"],
  ["shipping", "Phí vận chuyển"],
  ["packing-slip", "Phiếu giao hàng"],
  ["chat", "Chat AI"],
  ["translations", "Bản dịch"],
];

export default function SettingsTabs({ current, onOpen }) {
  return <nav className="admin-section-tabs admin-settings-tabs" aria-label="Các mục cài đặt">
    {SETTINGS_TABS.map(([key, label]) => <button type="button" key={key} aria-current={current === key ? "page" : undefined} onClick={() => onOpen(key)}>{label}</button>)}
  </nav>;
}
