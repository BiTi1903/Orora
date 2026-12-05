// Chọn nhiều dòng trong bảng có phân trang: bật/tắt từng dòng và ô "chọn cả trang" (có trạng thái nửa chọn).
export function pagePicker(picked, setPicked, pageKeys, disabled) {
  const all = pageKeys.length > 0 && pageKeys.every((key) => picked.has(key));
  const some = pageKeys.some((key) => picked.has(key));
  const update = (keys, on) => setPicked((current) => { const next = new Set(current); keys.forEach((key) => (on ? next.add(key) : next.delete(key))); return next; });
  return {
    togglePick: (key, on) => update([key], on),
    pageCheckbox: { checked: all, disabled: !pageKeys.length || disabled, ref: (element) => { if (element) element.indeterminate = some && !all; }, onChange: (event) => update(pageKeys, event.target.checked) },
  };
}
