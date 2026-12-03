// Chữ trên trang gửi đánh giá; admin chỉnh trong Admin › Đánh giá (lưu settings/home.reviewPageText).
export const REVIEW_PAGE_COPY = Object.freeze({
  eyebrow: "ORORA · Chia sẻ trải nghiệm",
  title: "Đánh giá sản phẩm",
  intro: "Cảm ơn bạn đã tin chọn ORORA. Chấm sao và viết vài dòng cho từng sản phẩm — đánh giá sẽ hiển thị kèm nhãn “Đã mua hàng” sau khi ORORA kiểm duyệt.",
  nameLabel: "Tên hiển thị",
  textPlaceholder: "Sản phẩm dùng thế nào, có hợp với bạn không…",
  submit: "Gửi đánh giá",
  thanks: "Cảm ơn bạn! Đánh giá sẽ hiển thị sau khi ORORA kiểm duyệt.",
  invalid: "Liên kết đánh giá không hợp lệ hoặc đã hết hạn. Vui lòng mở lại từ email ORORA.",
  loading: "Đang tải đơn hàng…",
  chooseStars: "Chọn số sao",
  star1: "Không hài lòng", star2: "Chưa ổn", star3: "Bình thường", star4: "Hài lòng", star5: "Rất hài lòng",
  pendingNote: "Đang chờ duyệt — bạn vẫn có thể sửa trước khi ORORA duyệt.",
  approvedNote: "Đánh giá đã được duyệt và đang hiển thị. Cảm ơn bạn!",
  lockedNote: "Đánh giá đã được ghi nhận.",
  sending: "Đang gửi…",
  homeLink: "Về trang chủ",
  continueLink: "Tiếp tục mua sắm",
  errorEmpty: "Chọn số sao và viết nhận xét cho ít nhất một sản phẩm.",
  errorStars: "Chọn số sao cho sản phẩm bạn đã viết nhận xét.",
  errorShort: "Viết vài dòng nhận xét (ít nhất 10 ký tự) để ORORA và khách khác tham khảo nhé.",
  errorSend: "Chưa gửi được đánh giá. Vui lòng thử lại sau.",
});
export const REVIEW_PAGE_FIELDS = [
  ["eyebrow", "Dòng nhỏ phía trên", 80], ["title", "Tiêu đề trang", 80], ["intro", "Lời mở đầu", 400],
  ["nameLabel", "Nhãn ô tên hiển thị", 60], ["textPlaceholder", "Gợi ý trong ô nhận xét", 120],
  ["submit", "Chữ nút gửi", 40], ["sending", "Chữ nút khi đang gửi", 40], ["thanks", "Lời cảm ơn sau khi gửi", 200], ["invalid", "Thông báo link không hợp lệ", 200],
  ["loading", "Dòng đang tải", 80], ["chooseStars", "Gợi ý chọn sao", 40],
  ["star1", "Nhãn 1 sao", 40], ["star2", "Nhãn 2 sao", 40], ["star3", "Nhãn 3 sao", 40], ["star4", "Nhãn 4 sao", 40], ["star5", "Nhãn 5 sao", 40],
  ["pendingNote", "Ghi chú đánh giá đang chờ duyệt", 160], ["approvedNote", "Ghi chú đánh giá đã duyệt", 160], ["lockedNote", "Ghi chú đánh giá đã ghi nhận", 160],
  ["homeLink", "Link về trang chủ (khi lỗi)", 40], ["continueLink", "Link sau khi gửi", 40],
  ["errorEmpty", "Lỗi: chưa đánh giá sản phẩm nào", 160], ["errorStars", "Lỗi: thiếu số sao", 160], ["errorShort", "Lỗi: nhận xét quá ngắn", 160], ["errorSend", "Lỗi: gửi không thành công", 160],
];
export function reviewPageCopy(home = {}) {
  const saved = home?.reviewPageText || {};
  return Object.fromEntries(Object.entries(REVIEW_PAGE_COPY).map(([key, value]) => [key, typeof saved[key] === "string" && saved[key].trim() ? saved[key].trim() : value]));
}
