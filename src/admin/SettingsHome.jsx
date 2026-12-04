import { openStoreSettings } from "./store-navigation";

// Trang tổng của khu Cài đặt: mỗi thẻ là một nhóm thiết lập, bấm để mở đúng chỗ chỉnh.
const GROUPS = [
  {
    title: "Bán hàng",
    items: [
      { key: "payments", label: "Thanh toán", text: "Kết nối PayOS, phương thức thanh toán, tự hủy đơn chưa thanh toán." },
      { key: "shipping", label: "Phí vận chuyển", text: "Bật tính ship theo địa chỉ, phí theo tỉnh/phường, ngưỡng miễn phí." },
      { key: "packing-slip", label: "Phiếu giao hàng", text: "Người gửi, lời nhắn, khổ giấy và kiểu chữ của phiếu in từ trang Đơn hàng." },
    ],
  },
  {
    title: "Khách hàng",
    items: [
      { key: "chat", label: "Chat AI", text: "Lời chào, giọng điệu và thông tin trợ lý tư vấn được dùng." },
      { key: "reviews", label: "Mời đánh giá", text: "Tự gửi email mời đánh giá sau khi đơn hoàn tất; chữ trên trang đánh giá." },
    ],
  },
  {
    title: "Website",
    items: [
      { key: "translations", label: "Bản dịch", text: "Chữ tiếng Anh và các ngôn ngữ khác của website." },
      { store: "links", label: "Kênh mua TikTok / Facebook", text: "Liên kết mua ngoài và cách hiển thị nút mua (mở trong Chỉnh giao diện)." },
      { store: "tracking", label: "Tra cứu đơn hàng", text: "Form khách tự tra cứu đơn (mở trong Chỉnh giao diện)." },
    ],
  },
];

export default function SettingsHome({ onOpen }) {
  return <div className="admin-settings-home">
    {GROUPS.map((group) => <section key={group.title} className="admin-card admin-settings-group" aria-labelledby={`settings-${group.title}`}>
      <h2 id={`settings-${group.title}`}>{group.title}</h2>
      <ul>
        {group.items.map((item) => <li key={item.label}>
          <button type="button" className="admin-settings-link" onClick={() => (item.store ? openStoreSettings(item.store) : onOpen(item.key))}>
            <strong>{item.label}</strong>
            <span>{item.text}</span>
            <span className="admin-settings-arrow" aria-hidden="true">›</span>
          </button>
        </li>)}
      </ul>
    </section>)}
  </div>;
}

