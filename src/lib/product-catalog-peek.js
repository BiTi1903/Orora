import { findProductByRoute } from "./product-identity.js";

// Danh mục sản phẩm công khai vừa tải (public-catalog.js đăng ký nguồn). Tách khỏi public-catalog.js để trang chi tiết
// đọc được mà không phụ thuộc lớp gọi dữ liệu; chưa có nguồn hoặc chưa tải xong thì trả undefined.
let source = () => undefined;
export function setPublicCatalogSource(read) {
  source = typeof read === "function" ? read : () => undefined;
}
// Sản phẩm đã có trong danh mục vừa tải (trang chủ đã tải): trang chi tiết hiện ngay, không qua khung chờ.
// undefined = chưa có sẵn, cần tải như thường.
export function peekPublicProduct(identifier) {
  const list = source();
  if (!identifier || !Array.isArray(list)) return undefined;
  const match = findProductByRoute(list, identifier);
  const product = match ? list.find((item) => item.id === match.id) : undefined;
  return product && product.active !== false ? product : undefined;
}
