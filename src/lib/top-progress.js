// Thanh tiến trình mảnh trên đầu trang: mỗi phần đang tải gọi startProgress() và gọi hàm trả về khi xong.
let pending = 0;
const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());

export function startProgress() {
  pending += 1;
  emit();
  let done = false;
  return () => {
    if (done) return;
    done = true;
    pending = Math.max(0, pending - 1);
    emit();
  };
}
export function subscribeProgress(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const progressActive = () => pending > 0;
