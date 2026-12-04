import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { progressActive, subscribeProgress } from "../lib/top-progress";
import "../styles/page-motion.css";

// Thanh mảnh trên đầu trang khi đang tải trang/sản phẩm (Admin › Chuyển trang và thanh tải).
// Chỉ hiện nếu tải lâu hơn 120ms để không nháy khi trang mở ngay.
export default function TopProgress({ enabled = true }) {
  const active = useSyncExternalStore(subscribeProgress, progressActive, () => false);
  const [shown, setShown] = useState(false);
  const bar = useRef(null);
  useEffect(() => {
    if (!enabled) return undefined;
    if (active && !shown) {
      const timer = setTimeout(() => setShown(true), 120);
      return () => clearTimeout(timer);
    }
    if (!active && shown) {
      const timer = setTimeout(() => setShown(false), 480);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [active, shown, enabled]);
  useLayoutEffect(() => {
    const element = bar.current;
    if (!element || typeof element.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (active) {
      element.getAnimations().forEach((animation) => animation.cancel());
      element.animate([{ transform: "scaleX(.06)" }, { transform: "scaleX(.9)" }], { duration: 8000, easing: "cubic-bezier(.08,.7,.2,1)", fill: "forwards" });
    } else {
      // Khung đầu để trống: chạy tiếp từ độ dài hiện tại mà không phải đọc style (không ép tính bố cục).
      element.animate([{ transform: "scaleX(1)", opacity: 1, offset: .55 }, { transform: "scaleX(1)", opacity: 0 }], { duration: 420, easing: "ease-out", fill: "forwards" });
    }
  }, [active, shown]);
  if (!enabled || !shown) return null;
  return <div className={`top-progress${active ? "" : " is-done"}`} aria-hidden="true" data-top-progress-bar=""><span ref={bar} /></div>;
}
