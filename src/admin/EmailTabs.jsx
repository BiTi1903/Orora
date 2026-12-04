import { useState } from "react";
import EmailExportMenu from "./EmailExportMenu";

// Thanh mục khu Email: chỉ còn việc về thư (soạn, đã gửi, tự động, lỗi cần xử lý).
// Danh sách người nhận (người đăng ký + người đặt hàng) nằm ở trang Khách hàng.
// "Thư đã gửi" gồm cả thư gửi người nhận tin và thư đơn hàng (chọn loại trong tab).
const EMAIL_TABS = [
  ["write", "Gửi thư"],
  ["history", "Thư đã gửi"],
  ["mail-auto", "Thư tự động"],
  ["mail-review", "Thư cần xử lý"],
];

export default function EmailTabs({ current, onOpen, reviewCount = 0 }) {
  return <nav className="admin-section-tabs" aria-label="Các mục email">
    {EMAIL_TABS.map(([key, label]) => <button type="button" key={key} aria-current={current === key ? "page" : undefined} onClick={() => onOpen(key)}>
      {label}{key === "mail-review" && reviewCount > 0 && <span className="admin-tab-count" aria-label={`${reviewCount} thư cần xử lý`}>{reviewCount}</span>}
    </button>)}
  </nav>;
}

export function EmailHeader({ children }) {
  const [notice, setNotice] = useState(null);
  return <>
    <div className="admin-top"><div><h1>Email</h1><p className="admin-muted">Soạn và gửi thư, xem thư đã gửi, sửa thư tự động và xử lý thư lỗi — gửi từ sales@ororavn.com. Danh sách người nhận ở trang Khách hàng.</p></div>
      <div className="admin-actions admin-page-actions">{children}<EmailExportMenu onNotice={setNotice} /></div></div>
    {notice && <p role="status" className={notice.error ? "admin-error" : "admin-success"}>{notice.text}</p>}
  </>;
}
