import { toCss } from './typography.js';
import { getLocale, translatePhrase } from './i18n.js';
export const ORDER_TRACKING_FIELDS = [
  ['nextNew','Bước tiếp theo — mới nhận','ORORA sẽ kiểm tra và liên hệ xác nhận đơn.'],
  ['nextConfirmed','Bước tiếp theo — đã xác nhận','ORORA sẽ chuẩn bị đơn và bàn giao cho đơn vị giao hàng.'],
  ['nextShipping','Bước tiếp theo — đang giao','Giữ điện thoại để đơn vị giao hàng có thể liên hệ.'],
  ['nextCompleted','Bước tiếp theo — hoàn tất','Liên hệ ORORA nếu bạn cần hỗ trợ sau khi nhận hàng.'],
  ['progressTitle','Chi tiết — tiến trình','Tình trạng đơn hàng'],
  ['createdLabel','Chi tiết — ngày đặt','Đặt lúc'],['updatedLabel','Chi tiết — ngày cập nhật','Cập nhật'],
  ['productSectionTitle','Chi tiết — nhóm sản phẩm','Sản phẩm đã đặt'],['productLabel','Chi tiết — nhãn sản phẩm','Sản phẩm'],['volumeLabel','Chi tiết — dung tích','Dung tích'],
  ['paymentSectionTitle','Chi tiết — nhóm thanh toán','Thông tin thanh toán'],['methodLabel','Chi tiết — phương thức','Phương thức thanh toán'],['trackingCodeLabel','Chi tiết — mã vận đơn','Mã vận đơn'],['payNowHeading','Chi tiết — tiêu đề khung chuyển khoản','Hoàn tất thanh toán chuyển khoản'],
  ['costSectionTitle','Chi tiết — nhóm chi phí','Chi tiết số tiền'],['subtotalLabel','Chi tiết — tiền sản phẩm','Tiền sản phẩm'],['discountLabel','Chi tiết — ưu đãi giảm giá','Ưu đãi'],['shippingLabel','Chi tiết — phí giao hàng','Phí giao hàng'],['totalLabel','Chi tiết — tổng tiền','Tổng tiền'],
  ['cancelledHelp','Chi tiết — đơn đã hủy','Đơn hàng đã được hủy. Liên hệ ORORA nếu bạn cần hỗ trợ.'],

  ['backLabel','Nút trở về','Trở về trang chủ'],
  ['eyebrow','Dòng chữ nhỏ','ORORA · ĐƠN HÀNG CỦA BẠN'],
  ['title','Tiêu đề trang','Tra cứu đơn hàng'],
  ['intro','Lời giới thiệu','Nhập số điện thoại hoặc mã đơn.'],
  ['formTitle','Tiêu đề khung nhập','Tra cứu đơn hàng'],
  ['phoneTab','Nút chọn số điện thoại','Số điện thoại'],['codeTab','Nút chọn mã đơn','Mã đơn'],
  ['phoneHint','Giải thích cách tra cứu bằng số điện thoại','Xem danh sách rút gọn các đơn đã đặt bằng số này'],['codeHint','Giải thích cách tra cứu bằng mã đơn','Nhập mã đơn kèm số điện thoại (hoặc 4 số cuối) để xem chi tiết'],
  ['phoneLabel','Nhãn ô số điện thoại','Số điện thoại đặt hàng'],['codeLabel','Nhãn ô mã đơn','Mã đơn hàng'],
  ['phonePlaceholder','Gợi ý ô số điện thoại','Nhập số điện thoại khi đặt hàng'],['codePlaceholder','Gợi ý ô mã đơn','Ví dụ: OW_1234C'],
  ['codePhoneLabel','Nhãn ô xác minh SĐT khi tra mã đơn','Số điện thoại hoặc 4 số cuối'],['codePhonePlaceholder','Gợi ý ô xác minh SĐT khi tra mã đơn','Ví dụ: 0901234567 hoặc 4567'],
  ['invalidCode','Báo lỗi mã đơn','Nhập mã đơn gồm 4–40 ký tự, dùng chữ cái, số, dấu gạch ngang hoặc gạch dưới.'],
  ['invalidPhone','Báo lỗi số điện thoại','Nhập số điện thoại gồm 7 đến 15 chữ số.'],
  ['invalidSuffix','Báo lỗi xác minh','Nhập số điện thoại đặt hàng hoặc 4 số cuối.'],
  ['submitLabel','Nút tra cứu','Tra cứu'],['loadingLabel','Chữ khi đang tra cứu','Đang tra cứu…'],
  ['help','Hướng dẫn dưới form','Tra bằng mã đơn cần kèm số điện thoại hoặc 4 số cuối để bảo vệ thông tin đơn hàng.'],
  ['guideTitle','Tiêu đề phần hướng dẫn','Hướng dẫn & hỗ trợ'],
  ['guideFirstTitle','Bước 1 — tiêu đề','Chọn cách tra cứu'],['guideFirstBody','Bước 1 — hướng dẫn','Dùng số điện thoại để tìm các đơn của bạn, hoặc mã đơn để xem một đơn cụ thể.'],
  ['guideSecondTitle','Bước 2 — tiêu đề','Nhập thông tin đặt hàng'],['guideSecondBody','Bước 2 — hướng dẫn','Mã đơn có trong email xác nhận hoặc màn hình đặt hàng thành công.'],
  ['guideThirdTitle','Bước 3 — tiêu đề','Xem tình trạng đơn'],['guideThirdBody','Bước 3 — hướng dẫn','Lọc theo tình trạng và chọn Xem chi tiết để kiểm tra sản phẩm, thanh toán và tổng tiền.'],
  ['scopeNote','Phạm vi tra cứu','Áp dụng cho đơn đặt trực tiếp trên website ORORA.'],
  ['contactLabel','Liên kết hỗ trợ','Cần hỗ trợ? Liên hệ ORORA'],
  ['resultTitle','Tiêu đề kết quả','Đơn hàng của bạn'],['resultSummary','Tóm tắt kết quả','Tìm thấy {count} đơn hàng.'],
  ['allLabel','Nút lọc tất cả','Tất cả'],['detailLabel','Nút xem chi tiết','Xem chi tiết'],
  ['paidLabel','Đơn đã thanh toán','Đã thanh toán'],['unpaidLabel','Đơn chưa thanh toán','Chưa thanh toán'],['refundedLabel','Đơn hoàn tiền','Đã hoàn tiền'],['paymentLabel','Nhãn thanh toán','Thanh toán'],
  ['quantityLabel','Nhãn số lượng','Số lượng'],['pendingTotalLabel','Chữ chưa xác nhận tổng tiền','Chờ xác nhận tổng tiền'],
  ['emptyFilterLabel','Không có đơn trong tình trạng đã chọn','Chưa có đơn thuộc tình trạng này trong các đơn đã tải.'],
  ['previousLabel','Nút trang trước','Trang trước'],['nextLabel','Nút trang sau','Trang sau'],['pageLabel','Thông tin trang','Trang {page}/{pages}'],
  ['moreLabel','Nút tải thêm đơn','Xem thêm đơn hàng'],['moreLoadingLabel','Chữ khi tải thêm đơn','Đang tải…'],
  ['moreHelp','Hướng dẫn tải thêm','Số lượng theo tình trạng tính trên các đơn đã tải. Xem thêm để kiểm tra đơn cũ hơn.'],
  ['statusHelp','Ghi chú dưới kết quả','Trạng thái do ORORA cập nhật khi xử lý đơn. Đây chưa phải hành trình vận chuyển trực tiếp từ đơn vị giao hàng.'],
];
export const TRACKING_RESULT_KEYS=['nextNew','nextConfirmed','nextShipping','nextCompleted','progressTitle','createdLabel','updatedLabel','productSectionTitle','productLabel','volumeLabel','paymentSectionTitle','methodLabel','trackingCodeLabel','payNowHeading','costSectionTitle','subtotalLabel','discountLabel','shippingLabel','totalLabel','cancelledHelp','paidLabel','unpaidLabel','refundedLabel','paymentLabel','resultTitle','resultSummary','allLabel','detailLabel','quantityLabel','pendingTotalLabel','emptyFilterLabel','previousLabel','nextLabel','pageLabel','moreLabel','moreLoadingLabel','moreHelp','statusHelp'];
export const TRACKING_STYLE_GROUPS=[['detailHeading','Chi tiết — tiêu đề nhóm'],['detailProduct','Chi tiết — tên sản phẩm'],['detailTotal','Chi tiết — tổng tiền'],['eyebrow','Dòng chữ nhỏ'],['title','Tiêu đề trang'],['intro','Lời giới thiệu'],['formTitle','Tiêu đề khung nhập'],['modeTitle','Tên cách tra cứu'],['modeBody','Mô tả cách tra cứu'],['label','Nhãn ô nhập'],['input','Chữ trong ô nhập'],['button','Nút tra cứu'],['guideTitle','Tiêu đề hướng dẫn'],['guideBody','Nội dung hướng dẫn'],['help','Ghi chú và liên hệ'],['resultTitle','Tiêu đề kết quả'],['resultBody','Nội dung kết quả']];
export function trackingCopy(value = {}, locale = getLocale()) {
  const isAdmin = typeof window !== 'undefined' && window.location?.pathname?.startsWith('/admin');
  return Object.fromEntries(ORDER_TRACKING_FIELDS.map(([key,,fallback]) => {
    const raw = typeof value?.[key] === 'string' && value[key].trim() ? value[key] : fallback;
    return [key, (!isAdmin && locale !== 'vi') ? translatePhrase(raw, locale) : raw];
  }));
}
export function trackingTemplate(value,fields){return value.replace(/\{(\w+)\}/g,(token,key)=>fields[key]??token);}
export function trackingTextSettings(value,key){
 return {...value?.[key],...value?.text?.[key]};
}
export function trackingStyle(value,key){const style=trackingTextSettings(value,key);return {...toCss(style),textDecoration:style.textDecoration};}
export function trackingTheme(value={}){
 const vars={};
 for(const [key,fallback,min,max] of [['formPadding',24,8,40],['fieldHeight',46,44,60]]){const n=Number(value[key]??fallback);vars[key==='formPadding'?'--tracking-form-padding':'--tracking-field-height']=`${Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback}px`;} 
 for(const [key,name] of [['accent','--tracking-accent'],['background','--tracking-card'],['surface','--tracking-surface'],['border','--tracking-border']])if(value[key])vars[name]=value[key];
 const radius=value.radius ?? value.cardRadius;
 if(radius!==''&&Number.isFinite(Number(radius)))vars['--tracking-radius']=`${Math.max(0,Math.min(40,Number(radius)))}px`;
 return vars;
}
