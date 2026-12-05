// Cổng chung cho phần cần Firebase ở trang chủ (cấu hình trực tiếp, danh mục, danh sách sản phẩm cho giỏ/tìm kiếm).
// Trang chủ có bản dựng sẵn (storefront-shell) thì Hero hiện từ bản đó; đợi trang vẽ xong và trình duyệt rảnh mới mở cổng,
// để mã Firebase (khoảng 140 KB) và lần dựng lại cả trang không tranh CPU với Hero lúc đầu.
// Trang khác (sản phẩm, Admin…) hoặc không có bản dựng sẵn: mở cổng ngay.
let gate = null;
const HOME = /^\/(?:en\/?|jp\/?)?$/;
function afterFirstPaint(win) {
  return new Promise(resolve => {
    win.requestAnimationFrame(() => win.setTimeout(() => {
      if (win.requestIdleCallback) win.requestIdleCallback(() => resolve(), { timeout: 1200 });
      else win.setTimeout(resolve, 200);
    }, 0));
  });
}
export function storefrontReady() {
  if (gate) return gate;
  const win = typeof window !== 'undefined' ? window : null;
  const shell = win && HOME.test(win.location.pathname) ? win.__ororaShellPromise : null;
  gate = shell
    ? Promise.resolve(shell).catch(() => null).then(value => (value && typeof value === 'object' ? afterFirstPaint(win) : undefined))
    : Promise.resolve();
  return gate;
}
