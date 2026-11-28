import { auth } from "../lib/firebaseAuth";
export async function orderRequest(body, params = {}, { signal } = {}) {
  const token = await auth?.currentUser?.getIdToken();
  if (!token) throw new Error("Vui lòng đăng nhập lại.");
  const query = new URLSearchParams(params).toString();
  const response = await fetch(`/api/admin-orders${query ? `?${query}` : ""}`, { signal, method: body ? "POST" : "GET", headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  let data;
  try { data = await response.json(); } catch { throw new Error("Chưa kết nối được máy chủ đơn hàng. Vui lòng thử lại sau ít giây."); }
  if (!response.ok) throw Object.assign(new Error(data.message || "Chưa xử lý được đơn hàng."), { status: response.status });
  return data;
}
export const MAIL_STATES = { awaiting_payment: "Chờ thanh toán", pending: "Chưa gửi", sending: "Đang gửi", stuck: "Cần kiểm tra", accepted: "Đã gửi đi", failed: "Gửi lỗi", unknown: "Cần kiểm tra" };
