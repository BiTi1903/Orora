import { configuredPaymentMethods } from "../lib/commerce";

export default function StoreStatus({ home, onOpen }) {
  const open = home.shopLinks?.checkoutEnabled === true && configuredPaymentMethods(home).length > 0;
  const label = home.loading ? "Đang kiểm tra nhận đơn…" : home.error ? "Chưa đọc được trạng thái nhận đơn"
    : open ? "Web đang nhận đơn thật" : "Web đang đóng nhận đơn";
  return <div className="store-status" data-open={open && !home.error && !home.loading}>
    <strong>{label}</strong>
    {onOpen && <button type="button" className="admin-btn" onClick={onOpen}>Quản lý nhận đơn</button>}
  </div>;
}
