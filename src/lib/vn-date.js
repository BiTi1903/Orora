// Ngày giờ hiển thị theo giờ Việt Nam; thiếu hoặc sai ngày thì hiện chữ thay thế.
export function vnDateTime(value, empty = "—") {
  if (value == null || value === "") return empty;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : empty;
}
