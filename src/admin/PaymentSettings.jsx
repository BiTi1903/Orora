import { lazy, Suspense } from "react";
import useHomeContent from "../hooks/useHomeContent";
import StoreStatus from "./StoreStatus";
const CheckoutTrial = lazy(() => import("./CheckoutTrial"));
import { useState } from "react";
import { orderRequest } from "./order-api";
import { openStoreSettings } from "./store-navigation";

// Cài đặt › Thanh toán: gom các thiết lập thanh toán trước đây nằm rải rác (menu ⋯ của Đơn hàng, Chỉnh giao diện).
export default function PaymentSettings() {
  const home = useHomeContent({ raw:true });
  const [trial, setTrial] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const connect = async () => {
    if (busy) return;
    setBusy(true); setNotice(null);
    try {
      const result = await orderRequest({ action: "confirmPayosWebhook" });
      setNotice({ text: result.message || "Đã kết nối Webhook PayOS thành công." });
    } catch (error) {
      setNotice({ error: true, text: error.message });
    } finally { setBusy(false); }
  };
  return <section className="payment-settings" aria-busy={busy}>
    <div className="admin-top"><div><h1>Thanh toán</h1><p className="admin-muted">Cổng PayOS, phương thức khách được chọn và xử lý đơn chưa thanh toán.</p></div></div>
    {trial && <Suspense fallback={<p role="status">Đang mở form thử…</p>}><CheckoutTrial home={home} onClose={()=>setTrial(false)} /></Suspense>}
    {notice && <p role={notice.error ? "alert" : "status"} className={notice.error ? "admin-error" : "admin-success"}>{notice.text}</p>}
    <div className="admin-card admin-form">
      <h2>Phương thức thanh toán & kênh mua</h2>
      <p className="admin-muted">Bật/tắt phương thức thanh toán cho đơn web và liên kết mua qua TikTok Shop, Facebook. Mở từng mục để chỉnh và xem trước.</p>
      <StoreStatus home={home} />
      <div className="payment-shortcuts">
        <button type="button" className="admin-btn primary" disabled={home.loading || !!home.error} onClick={()=>setTrial(true)}>Thử đặt hàng</button>
        <button type="button" className="admin-btn" onClick={() => openStoreSettings("links")}>Mở Kênh mua & thanh toán</button>
        <button type="button" className="admin-btn" onClick={() => openStoreSettings("orderform")}>Form đặt hàng</button>
        <button type="button" className="admin-btn" onClick={() => openStoreSettings("ordersuccess")}>Biên lai và chuyển khoản</button>
      </div>
    </div>
    <div className="admin-card admin-form">
      <h2>Cổng thanh toán PayOS</h2>
      <p className="admin-muted">Chỉ cần kết nối một lần sau khi nhập hoặc đổi khóa PayOS trên Vercel. Khi khách chuyển khoản, PayOS báo về để đơn tự chuyển sang “Đã thanh toán”.</p>
      <div><button type="button" className="admin-btn" aria-busy={busy} disabled={busy} onClick={connect}>{busy ? "Đang kết nối PayOS…" : "Kết nối Webhook PayOS"}</button></div>
    </div>
    <div className="admin-card admin-form">
      <h2>Đơn chưa thanh toán</h2>
      <p className="admin-muted">Bật/tắt tự hủy đơn PayOS chưa thanh toán và chỉnh lời nhắc khi khách rời trang lúc chưa trả tiền.</p>
      <div><button type="button" className="admin-btn" onClick={() => openStoreSettings("ordersuccess:osLeave")}>Mở thiết lập tự hủy & nhắc thanh toán</button></div>
    </div>
  </section>;
}
