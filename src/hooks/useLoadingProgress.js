import { useEffect } from "react";
import { startProgress } from "../lib/top-progress";

// Báo cho thanh tiến trình đầu trang biết khối này đang tải (khi active = true).
export default function useLoadingProgress(active = true) {
  useEffect(() => (active ? startProgress() : undefined), [active]);
}
