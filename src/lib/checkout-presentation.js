import {SHIPPING_THRESHOLD_COPY} from './shipping.js';
import {toCss} from './typography.js';
import {boundedOrDefault as bounded} from './bounded.js';

export const CHECKOUT_COPY={
 discardTitle:'Đóng form? Thông tin liên hệ vẫn được giữ trong tab này.', keepEditing:'Tiếp tục nhập', discardForm:'Đóng form',
 title:'Đặt hàng trên website',
 checkoutClosed:'Website đang tạm ngừng nhận đơn mới.',
 intro:'Kiểm tra sản phẩm và nhập thông tin nhận hàng.',
 volumeLabel:'Dung tích',
 quantityLabel:'Số lượng',
 recipientHeading:'Thông tin người nhận',
 nameLabel:'Họ và tên',
 namePlaceholder:'Nguyễn Văn A',
 phoneLabel:'Số điện thoại',
 phonePlaceholder:'09xx xxx xxx',
 emailLabel:'Email nhận xác nhận đơn',
 emailPlaceholder:'email@domain.com',
 cartReminderNotice:'Nếu bạn chưa kịp hoàn tất, ORORA có thể gửi 1 email nhắc giỏ hàng.',
 addressHeading:'Địa chỉ giao hàng',
 provinceLabel:'Tỉnh / Thành phố',
 provincePlaceholder:'Chọn tỉnh/thành',
 wardLabel:'Phường / Xã',
 wardPlaceholder:'Chọn phường/xã',
 addressDetailLabel:'Số nhà, tên đường',
 addressDetailPlaceholder:'Số nhà, tên đường, tòa nhà, hẻm…',
 addressHint:'Chọn địa chỉ để tính phí giao hàng.',
 paymentHeading:'Thanh toán',
 paymentMethodLabel:'Phương thức thanh toán',
 noteLabel:'Thêm ghi chú cho đơn hàng',
 noteFieldLabel:'Ghi chú (không bắt buộc)',
 notePlaceholder:'Lời nhắn giao hàng hoặc khung giờ nhận thuận tiện…',
 giftLabel:'🎁 Gói quà & thiệp lời nhắn',
 giftWrapLabel:'Gói quà giúp tôi',
 giftMessageLabel:'Lời nhắn trên thiệp (không bắt buộc)',
 giftMessagePlaceholder:'Ví dụ: Chúc mừng sinh nhật, thương gửi…',
 giftHint:'ORORA viết tay lời nhắn lên thiệp và không kèm hóa đơn giá trong hộp quà.',
 summaryHeading:'Tóm tắt đơn hàng',
 shippingFeeLabel:'Phí giao hàng',
 shippingUnknownLabel:'Chọn tỉnh và phường để tính phí',
 shippingFreeLabel:'Miễn phí',
 freeShipReachedLabel:'🎉 Đơn của bạn được miễn phí vận chuyển',
 freeShipRemainingLabel:SHIPPING_THRESHOLD_COPY,
 promotionLabel:'Mã quà', promotionApply:'Áp dụng', promotionSavings:'Bạn tiết kiệm',
 subtotalPendingLabel:'Tạm tính (chưa gồm phí giao)',
 totalLabel:'Tổng thanh toán',
 paymentHint:'Chưa thu tiền tại bước đặt đơn. ORORA sẽ hướng dẫn thanh toán sau khi tiếp nhận.',
 codPaymentHint:'Bạn thanh toán khi nhận hàng.',
 bankPaymentHint:'Mã VietQR và thông tin chuyển khoản hiện ngay sau khi bạn đặt đơn; ORORA tự xác nhận khi nhận được tiền.',
 selectionEdit:'Thay đổi',selectionDone:'Thu gọn',
 marketingConsentText:'Nhận tin về sản phẩm mới và mã quà từ ORORA (tùy chọn).',
 policyLink:'Chính sách bảo mật & đổi trả',
 consentText:'Tôi đồng ý để ORORA liên hệ, gửi email xác nhận và xử lý đơn hàng theo thông tin đã cung cấp.',
};
export const CHECKOUT_RECEIPT_COPY={
 receiptTitle:'Đã nhận đơn hàng',
 leaveTitle:'Đơn chưa thanh toán',
 leaveBody:'Bạn chưa hoàn tất chuyển khoản cho đơn {{code}}. Nếu thoát mà không thanh toán, ORORA sẽ hủy đơn để giữ hàng cho khách khác.',
 leaveContinue:'Tiếp tục thanh toán',
 leaveCancel:'Hủy đơn này',
 leaveCancelled:'Đã hủy đơn. Sản phẩm đã được trả lại kho, bạn có thể đặt lại bất cứ lúc nào.',
 receiptAutoCancelNote:'Đơn sẽ tự hủy nếu chưa thanh toán sau {{minutes}} phút.',
 receiptCodeLabel:'Mã đơn hàng',
 receiptMessage:'',
 receiptContactLabel:'Xác nhận đơn nhanh',
 receiptContactHint:'Gửi ảnh đơn hàng trực tiếp qua Zalo cho ORORA',
 receiptZaloLabel:'Xác nhận qua Zalo',
 receiptFacebookLabel:'Xác nhận qua Facebook',
 receiptSaveLabel:'Lưu ảnh đơn hàng',
 receiptSaveHint:'Giữ lại thông tin để tiện tra cứu',
 receiptDownloadNote:'Ảnh có thông tin người nhận. Trên điện thoại hỗ trợ chia sẻ, ấn Zalo sẽ mở hộp chọn gửi kèm ảnh; nếu không hỗ trợ sẽ tải ảnh dự phòng.',
 receiptDetailsHeading:'Chi tiết đơn hàng',
 receiptProductLabel:'Sản phẩm',
 receiptPaymentLabel:'Thanh toán',
 receiptSubtotalLabel:'Tiền sản phẩm',
 receiptShippingLabel:'Phí giao hàng',
 receiptTotalLabel:'Tổng thanh toán',
 receiptRecipientHeading:'Thông tin người nhận',
 receiptNextStepsHeading:'Bước tiếp theo',
 receiptNextStepsBody:'ORORA sẽ liên hệ xác nhận đơn và giao hàng trong thời gian sớm nhất. Bạn có thể bấm Zalo bên trên hoặc lưu ảnh đơn hàng để tiện tra cứu.',
 receiptMessageTransfer:'',
 receiptContactLabelTransfer:'Liên hệ ORORA',
 receiptContactHintTransfer:'Cần hỗ trợ về đơn hoặc chuyển khoản? Nhắn ORORA qua Zalo',
 receiptZaloLabelTransfer:'Liên hệ qua Zalo',
 receiptFacebookLabelTransfer:'Liên hệ qua Facebook',
 receiptNextStepsBodyTransfer:'Sau khi nhận được chuyển khoản, ORORA sẽ tự xác nhận đơn và chuẩn bị giao hàng sớm nhất. Nếu cần hỗ trợ, bạn có thể liên hệ ORORA qua Zalo bên trên.',
 bankHeading:'Thông tin chuyển khoản',
 receiptPaidTitle:'Đã nhận thanh toán thành công!',
 receiptPaidBody:'ORORA đã nhận {{amount}} cho đơn {{code}} và sẽ chuẩn bị giao hàng.',
 receiptUnderpaid:'Số tiền nhận được chưa đủ. Vui lòng liên hệ ORORA với mã đơn để đối soát trước khi chuyển thêm.',
 receiptProcessing:'ORORA đang đối soát khoản thanh toán. Vui lòng không chuyển thêm tiền.',
 receiptManual:'ORORA sẽ kiểm tra chuyển khoản thủ công. Vui lòng chỉ chuyển một lần và giữ lại biên lai.',

 bankName:'',
 bankAccountNumber:'',
 bankAccountName:'',
 bankTransferNote:'Thanh toán đơn {{code}}',
 receiptEmailNote:'ORORA sẽ gửi email xác nhận trong ít phút; nếu không thấy hãy kiểm tra thư rác hoặc tra cứu đơn.',
 receiptTrackingLabel:'Tra cứu đơn',
 receiptCloseLabel:'Tiếp tục mua sắm',
};
/** Đơn chuyển khoản dùng bộ chữ “Liên hệ…”; COD giữ chữ “Xác nhận…”. Mỗi bộ sửa riêng trong Admin. */
const TRANSFER_RECEIPT_KEYS=new Set(['receiptMessage','receiptContactLabel','receiptContactHint','receiptZaloLabel','receiptFacebookLabel','receiptNextStepsBody']);
export function receiptCopyKey(key,paymentMethod){
 return paymentMethod==='bank_transfer'&&TRANSFER_RECEIPT_KEYS.has(key)?`${key}Transfer`:key;
}
export function receiptText(appearance={},key,paymentMethod){
 const k=receiptCopyKey(key,paymentMethod),value=appearance?.[k];
 return typeof value==='string'&&value.trim()?value:CHECKOUT_RECEIPT_COPY[k];
}
export const CHECKOUT_FRAME_FIELDS=[
 ['formWidth','Chiều rộng form (px)',600,320,800],
 ['formPadding','Đệm trong form (px)',18,10,32],
 ['formRadius','Bo góc form (px)',20,0,32],
 ['mobileTopGap','Khoảng hở phía trên trên điện thoại (px)',48,0,160],
];
export const CHECKOUT_EXTRA_FIELDS=[
 ['cardRadius','Bo góc các khối mục (px)',15,0,28],
 ['inputRadius','Bo góc ô nhập liệu (px)',11,0,24],
];
export const RECEIPT_FRAME_FIELDS=[
 ['receiptWidth','Chiều rộng hộp thoại (px)',560,320,800],
 ['receiptPadding','Đệm trong hộp thoại (px)',18,10,32],
 ['receiptRadius','Bo góc hộp thoại (px)',22,0,36],
 ['receiptBannerRadius','Bo góc khung mã đơn (px)',16,0,32],
 ['receiptCardRadius','Bo góc thẻ chi tiết (px)',15,0,28],
];
export function checkoutStyle(value={}){
 return {
  '--checkout-bg':value.formBackground||'#fffafb',
  ...Object.fromEntries([...CHECKOUT_FRAME_FIELDS,...CHECKOUT_EXTRA_FIELDS].map(([key,,fallback,min,max])=>[`--checkout-${key}`,`${bounded(value[key],fallback,min,max)}px`])),
  ...(value.formBorderColor?{'--checkout-border':value.formBorderColor}:{}),
  ...(value.headerBackground?{'--checkout-header-bg':value.headerBackground}:{}),
  ...(value.closeColor?{'--checkout-close-color':value.closeColor}:{}),
  ...(value.closeBackground?{'--checkout-close-bg':value.closeBackground}:{}),
  ...(value.closeBorderColor?{'--checkout-close-border':value.closeBorderColor}:{}),
  ...(value.productCardBackground?{'--checkout-product-bg':value.productCardBackground}:{}),
  ...(value.productCardBorderColor?{'--checkout-product-border':value.productCardBorderColor}:{}),
  ...(value.pricePillBackground?{'--checkout-price-bg':value.pricePillBackground}:{}),
  ...(value.cardBackground?{'--checkout-card-bg':value.cardBackground}:{}),
  ...(value.cardBorderColor?{'--checkout-card-border':value.cardBorderColor}:{}),
  ...(value.inputBackground?{'--checkout-input-bg':value.inputBackground}:{}),
  ...(value.inputBorderColor?{'--checkout-input-border':value.inputBorderColor}:{}),
  ...(value.summaryBackground?{'--checkout-summary-bg':value.summaryBackground}:{}),
  ...(value.summaryBorderColor?{'--checkout-summary-border':value.summaryBorderColor}:{}),
  ...(value.accentColor?{'--checkout-accent':value.accentColor}:{}),
  ...(value.freeShipBackground?{'--checkout-free-bg':value.freeShipBackground}:{}),
  ...(value.freeShipColor?{'--checkout-free-color':value.freeShipColor}:{}),
  ...(value.freeShipPendingBackground?{'--checkout-free-pending-bg':value.freeShipPendingBackground}:{}),
  ...(value.freeShipPendingColor?{'--checkout-free-pending-color':value.freeShipPendingColor}:{}),
  ...(Number.isFinite(value.freeShipRadius)?{'--checkout-free-radius':`${Math.min(30,Math.max(0,value.freeShipRadius))}px`}:{}),
  ...(Number.isFinite(value.freeShipPaddingY)?{'--checkout-free-pad-y':`${Math.min(30,Math.max(0,value.freeShipPaddingY))}px`}:{}),
  ...(Number.isFinite(value.freeShipPaddingX)?{'--checkout-free-pad-x':`${Math.min(40,Math.max(0,value.freeShipPaddingX))}px`}:{}),
  ...(Number.isFinite(value.freeShipBorderWidth)?{'--checkout-free-border-width':`${Math.min(8,Math.max(0,value.freeShipBorderWidth))}px`}:{}),
 };
}
export function checkoutSubmitStyle(appearance={},busy=false){
 const baseStyle=busy?appearance.loadingStyle:appearance.orderSubmitStyle;
 return {
  ...(appearance.orderSubmitBackground?{background:appearance.orderSubmitBackground}:{}),
  ...(appearance.orderSubmitBorderColor?{borderColor:appearance.orderSubmitBorderColor}:{}),
  ...(appearance.orderSubmitRadius!=null?{borderRadius:`${bounded(appearance.orderSubmitRadius,14,0,32)}px`}:{}),
  ...(appearance.orderSubmitHeight!=null?{minHeight:`${bounded(appearance.orderSubmitHeight,48,36,68)}px`}:{}),
  ...toCss(baseStyle,{responsive:true}),
  ...(baseStyle?.textDecoration?{textDecoration:baseStyle.textDecoration}:{}),
 };
}
export function receiptModalStyle(value={}){
 return {
  ...checkoutStyle(value),
  ...Object.fromEntries(RECEIPT_FRAME_FIELDS.map(([key,,fallback,min,max])=>[`--${key}`,`${bounded(value[key],fallback,min,max)}px`])),
  '--receipt-size':`${bounded(value.receiptFontSize,13,12,18)}px`,
  '--receipt-accent':value.receiptAccent||'#b8446d',
  '--receipt-surface':value.receiptBackground||'#fff5f8',
  ...(value.receiptModalBackground?{'--receipt-modal-bg':value.receiptModalBackground,background:value.receiptModalBackground}:{}),
  ...(value.receiptModalBorderColor?{'--receipt-modal-border':value.receiptModalBorderColor,borderColor:value.receiptModalBorderColor}:{}),
  ...(value.receiptBannerBackground?{'--receipt-banner-bg':value.receiptBannerBackground}:{}),
  ...(value.receiptBannerBorderColor?{'--receipt-banner-border':value.receiptBannerBorderColor}:{}),
  ...(value.receiptCardBackground?{'--receipt-card-bg':value.receiptCardBackground}:{}),
  ...(value.receiptCardBorderColor?{'--receipt-card-border':value.receiptCardBorderColor}:{}),
  ...(value.receiptActionsBorderColor?{'--receipt-actions-border':value.receiptActionsBorderColor}:{}),
  ...(value.receiptZaloBackground?{'--receipt-zalo-bg':value.receiptZaloBackground}:{}),
  ...(value.receiptZaloColor?{'--receipt-zalo-color':value.receiptZaloColor}:{}),
  ...(value.receiptCloseBackground?{'--receipt-close-bg':value.receiptCloseBackground}:{}),
  ...(value.receiptCloseBorderColor?{'--receipt-close-border':value.receiptCloseBorderColor}:{}),
  ...(value.receiptCloseIconColor?{'--receipt-close-icon-color':value.receiptCloseIconColor}:{}),
  ...(value.receiptCloseIconBackground?{'--receipt-close-icon-bg':value.receiptCloseIconBackground}:{}),
  ...(value.receiptCloseIconBorderColor?{'--receipt-close-icon-border':value.receiptCloseIconBorderColor}:{}),
  ...toCss(value.receiptTextStyle,{responsive:true}),
 };
}

export function checkoutLeaveStyle(appearance = {}) {
 const leaveFrame=appearance.receiptLeaveFrame||{};
 const px=(value,min,max)=>Number.isFinite(Number(value))&&value!==''&&value!=null?`${Math.max(min,Math.min(max,Number(value)))}px`:undefined;
 return {...toCss(appearance.receiptLeaveStyle,{responsive:true}),
  '--leave-bg':leaveFrame.background,'--leave-border':leaveFrame.borderColor,'--leave-border-width':px(leaveFrame.borderWidth,0,6),
  '--leave-radius':px(leaveFrame.radius,0,40),'--leave-padding':px(leaveFrame.padding,8,40),'--leave-shadow':leaveFrame.shadow===false?'none':undefined,
  '--leave-title':leaveFrame.titleColor,'--leave-title-size':px(leaveFrame.titleSize,12,32),'--leave-note':leaveFrame.noteColor,
  '--leave-continue-bg':leaveFrame.continueBackground,'--leave-continue-text':leaveFrame.continueText,
  '--leave-cancel-bg':leaveFrame.cancelBackground,'--leave-cancel-text':leaveFrame.cancelText,'--leave-cancel-border':leaveFrame.cancelBorder,
  '--leave-button-radius':px(leaveFrame.buttonRadius,0,40),'--leave-button-height':px(leaveFrame.buttonHeight,44,72)};
}
