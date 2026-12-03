import { createContext, useContext } from "react";

// Các thuộc tính "kiểu chữ" được sao chép / áp bộ kiểu. Không gồm căn lề và khoảng cách (thuộc bố cục).
export const TYPE_KEYS = ["fontFamily", "fontSize", "mobileFontSize", "fontWeight", "color", "letterSpacing", "lineHeight", "italic", "textTransform"];

// Bộ kiểu có sẵn: chọn một lần là đủ cỡ chữ máy tính/điện thoại, độ đậm, giãn chữ, giãn dòng.
export const BUILT_IN_TYPE_PRESETS = [
  { id: "display-xl", name: "Tiêu đề lớn", role: "display", style: { fontSize: 64, mobileFontSize: 36, fontWeight: 500, lineHeight: 1.1, letterSpacing: -0.5, textTransform: "", italic: false } },
  { id: "display-md", name: "Tiêu đề vừa", role: "display", style: { fontSize: 40, mobileFontSize: 28, fontWeight: 500, lineHeight: 1.2, letterSpacing: -0.3, textTransform: "", italic: false } },
  { id: "display-sm", name: "Tiêu đề nhỏ", role: "display", style: { fontSize: 24, mobileFontSize: 20, fontWeight: 600, lineHeight: 1.3, letterSpacing: 0, textTransform: "", italic: false } },
  { id: "body", name: "Đoạn văn", role: "body", style: { fontSize: 16, mobileFontSize: 15, fontWeight: 400, lineHeight: 1.7, letterSpacing: 0, textTransform: "", italic: false } },
  { id: "caption", name: "Chú thích", role: "body", style: { fontSize: 13, mobileFontSize: 12, fontWeight: 500, lineHeight: 1.5, letterSpacing: 0.3, textTransform: "", italic: false } },
  { id: "eyebrow", name: "Nhãn nhỏ chữ hoa", role: "body", style: { fontSize: 12, mobileFontSize: 11, fontWeight: 600, lineHeight: 1.4, letterSpacing: 2, textTransform: "uppercase", italic: false } },
  { id: "button", name: "Chữ trên nút", role: "body", style: { fontSize: 15, mobileFontSize: 14, fontWeight: 600, lineHeight: 1.2, letterSpacing: 0.3, textTransform: "", italic: false } },
];

export function pickTypeStyle(style = {}) {
  const out = {};
  for (const key of TYPE_KEYS) {
    const value = style[key];
    if (value === undefined || value === null || value === "") continue;
    if (key === "mobileFontSize" && !(Number(value) > 0)) continue;
    out[key] = value;
  }
  return out;
}

// Bộ nhớ tạm "Sao chép kiểu": dùng chung cho mọi phần đang mở, giữ qua lần tải lại trong cùng trình duyệt.
const STORAGE_KEY = "orora-admin-type-clipboard";
const listeners = new Set();
let clipboard = null;
try { clipboard = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch { clipboard = null; }
export const getTypeClipboard = () => clipboard;
export function subscribeTypeClipboard(listener) { listeners.add(listener); return () => listeners.delete(listener); }
export function setTypeClipboard(style) {
  clipboard = style ? { ...style } : null;
  try { if (clipboard) localStorage.setItem(STORAGE_KEY, JSON.stringify(clipboard)); else localStorage.removeItem(STORAGE_KEY); } catch { /* chỉ giữ trong phiên */ }
  listeners.forEach((listener) => listener());
}

// Bộ kiểu người quản trị tự lưu (navStyles.surfaces.typePresets) + font thương hiệu để áp đúng họ chữ.
export const TypePresetContext = createContext(null);
export const useTypePresets = () => useContext(TypePresetContext);
