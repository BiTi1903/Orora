import { useState } from "react";
import ModalDialog from "../components/ModalDialog";
import OrderMailHistory from "./OrderMailHistory";
import OrderEmails from "./OrderEmails";

// Email › Thư đơn hàng: lịch sử thư đã gửi cho các đơn. "Dùng lại" mở khung soạn ngay tại đây,
// không phải chuyển sang Đơn hàng.
export default function OrderMailsPage() {
  const [composer, setComposer] = useState(null);
  const [revision, setRevision] = useState(0);
  return <>
    <OrderMailHistory refreshKey={revision} onReuse={(draft, original) => setComposer({ draft, original })} />
    {composer && <ModalDialog title="Gửi email đơn hàng" className="admin-order-modal" onClose={() => setComposer(null)}>
      <p className="admin-context-note">{composer.original ? "Đã chép mẫu vào thư mới. Chọn đơn và kiểm tra nội dung trước khi gửi." : "Nội dung được chép từ thư cũ. Kiểm tra lại tên khách, mã đơn, địa chỉ và số tiền trước khi gửi."}</p>
      <OrderEmails purpose="send" initialDraft={composer.draft} onSent={() => setRevision((value) => value + 1)} />
    </ModalDialog>}
  </>;
}
