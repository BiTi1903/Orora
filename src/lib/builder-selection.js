// Khung xem trước trong Admin: bấm một phần tử để chọn chỉnh, phần đang chọn có viền. Trang thật không bị ảnh hưởng.
export function builderSelection(preview, selectedElement, onSelect) {
  return {
    select: (key) => (event) => {
      if (!preview || !onSelect) return;
      event.preventDefault();
      event.stopPropagation();
      onSelect(key);
    },
    selectedClass: (key) => (preview && selectedElement === key ? "builder-selected" : ""),
  };
}

// Thuộc tính gắn vào phần tử chọn được trong khung xem trước: data-builder-key, viền khi đang chọn, bấm để chọn.
// Ngoài khung xem trước chỉ giữ className gốc. preventDefault=false cho ô nhập để vẫn gõ/chọn được trong form.
export function builderMark(enabled, selectedElement, onSelect, { preventDefault = true } = {}) {
  return (key, base = "") => enabled && onSelect ? {
    "data-builder-key": key,
    className: `${base}${selectedElement === key ? " builder-selected" : ""}`.trim() || undefined,
    onClick: (event) => { if (preventDefault) event.preventDefault(); event.stopPropagation(); onSelect(key); },
  } : { className: base || undefined };
}
