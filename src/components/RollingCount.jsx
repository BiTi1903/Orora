import { useEffect, useState } from "react";
import "../styles/rolling-count.css";

// Số lăn như đồng hồ đếm: số cũ trượt ra, số mới trượt vào (tăng thì lăn lên, giảm thì lăn xuống).
// Lần hiện đầu tiên không lăn; xong hiệu ứng thì bỏ số cũ khỏi trang để chữ của nút luôn đúng.
// Thiết bị yêu cầu giảm chuyển động hoặc Admin tắt thì đổi số ngay.
const numeric = (value) => Number.parseInt(String(value), 10) || 0;
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export default function RollingCount({ value, enabled = true, className = "" }) {
  const [state, setState] = useState({ current: value, previous: null, dir: "up", key: 0 });
  if (state.current !== value) {
    const animate = enabled && !reducedMotion();
    setState((old) => ({ current: value, previous: animate ? old.current : null, dir: numeric(value) >= numeric(old.current) ? "up" : "down", key: old.key + 1 }));
  }
  useEffect(() => {
    if (state.previous == null) return undefined;
    const key = state.key;
    const timer = setTimeout(() => setState((old) => (old.key === key ? { ...old, previous: null } : old)), 480);
    return () => clearTimeout(timer);
  }, [state.key, state.previous]);
  if (state.previous == null) return <span className={className || undefined}>{value}</span>;
  return <span key={state.key} className={`rolling-count ${className}`.trim()} data-dir={state.dir}>
    <span className="rolling-count-old" aria-hidden="true">{state.previous}</span>
    <span className="rolling-count-new">{value}</span>
  </span>;
}
