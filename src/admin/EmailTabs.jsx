import { useState } from "react";
import EmailExportMenu from "./EmailExportMenu";

// Thanh mục chung của khu Email: mọi việc về thư nằm một chỗ (danh sách, gửi thư, đã gửi,
// thư đơn hàng, thư tự động, thư lỗi cần xử lý). Xuất Excel là nút trên đầu trang, không chiếm tab.
const EMAIL_TABS = [
  ["contacts", "Danh sách email"],
  ["write", "Gửi thư"],
  ["history", "Đã gửi"],
  ["order-mails", "Thư đơn hàng"],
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
    <div className="admin-top"><div><h1>Email</h1><p className="admin-muted">Người đăng ký, thư gửi khách, thư đơn hàng và thư lỗi cần xử lý — gửi từ sales@ororavn.com.</p></div>
      <div className="admin-actions admin-page-actions">{children}<EmailExportMenu onNotice={setNotice} /></div></div>
    {notice && <p role="status" className={notice.error ? "admin-error" : "admin-success"}>{notice.text}</p>}
  </>;
}
