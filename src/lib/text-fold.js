// Bỏ dấu tiếng Việt (kể cả đ→d) và chữ thường để tìm kiếm không phân biệt dấu.
export const foldText = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
