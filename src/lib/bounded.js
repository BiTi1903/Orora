// Giới hạn một giá trị cấu hình trong khoảng [min, max]; giá trị không phải số thì dùng mặc định.
// bounded: chỉ thiếu (null/undefined) mới lấy mặc định; ô để trống ("") tính là 0.
export const bounded = (value, fallback, min, max) => {
  const number = Number(value ?? fallback);
  return Math.max(min, Math.min(max, Number.isFinite(number) ? number : fallback));
};

// boundedOrDefault: ô để trống ("") cũng lấy mặc định.
export const boundedOrDefault = (value, fallback, min, max) => {
  const number = value == null || value === "" ? fallback : Number(value);
  return Math.max(min, Math.min(max, Number.isFinite(number) ? number : fallback));
};
