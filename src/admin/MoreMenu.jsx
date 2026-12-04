import { useEffect, useRef } from "react";

// Menu "⋯" gọn: gom các thao tác phụ để mỗi khu vực chỉ còn một nút chính.
// Bấm ra ngoài hoặc nhấn Esc thì đóng; bấm một mục cũng tự đóng.
// `trigger` thay chữ trên nút (mặc định "⋯"), ví dụ "Xuất Excel ▾".
export default function MoreMenu({ label = "Thêm thao tác", className = "", align = "right", trigger, disabled = false, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const close = (event) => {
      const node = ref.current;
      if (!node?.open) return;
      if (event.type === "keydown" ? event.key === "Escape" : !node.contains(event.target)) node.open = false;
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, []);
  return <details ref={ref} className={`admin-more-menu is-${align} ${className}`.trim()} onToggle={(event) => {
    // Trong bảng có thanh cuộn riêng, menu ở dòng cuối có thể bị che: cuộn vừa đủ để thấy hết.
    if (event.currentTarget.open) event.currentTarget.querySelector(".admin-more-panel")?.scrollIntoView?.({ block: "nearest" });
  }}>
    <summary className={`admin-btn admin-more-trigger${trigger ? " has-text" : ""}`} aria-label={label} title={label} aria-disabled={disabled || undefined} onClick={(event) => { if (disabled) event.preventDefault(); }}>{trigger ? <span aria-hidden="true">{trigger}</span> : <span aria-hidden="true">⋯</span>}</summary>
    <div className="admin-more-panel" role="menu" onClick={(event) => { if (event.target.closest("button:not([data-keep-open]), a")) ref.current.open = false; }}>{children}</div>
  </details>;
}
