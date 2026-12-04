// Thanh mục chung của khu Email: danh sách, gửi thư, đã gửi, thư lỗi cần xử lý, xuất file.
const EMAIL_TABS = [
  ["contacts", "Danh sách email"],
  ["write", "Gửi thư"],
  ["history", "Đã gửi"],
  ["mail-review", "Thư cần xử lý"],
  ["export", "Xuất file"],
];

export default function EmailTabs({ current, onOpen, reviewCount = 0 }) {
  return <nav className="admin-section-tabs" aria-label="Các mục email">
    {EMAIL_TABS.map(([key, label]) => <button type="button" key={key} aria-current={current === key ? "page" : undefined} onClick={() => onOpen(key)}>
      {label}{key === "mail-review" && reviewCount > 0 && <span className="admin-tab-count" aria-label={`${reviewCount} thư cần xử lý`}>{reviewCount}</span>}
    </button>)}
  </nav>;
}

export function EmailHeader({ children }) {
  return <div className="admin-top"><div><h1>Email</h1><p className="admin-muted">Người đăng ký, thư gửi khách và thư lỗi cần xử lý — gửi từ sales@ororavn.com.</p></div>{children}</div>;
}
