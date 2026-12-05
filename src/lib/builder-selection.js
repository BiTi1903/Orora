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
