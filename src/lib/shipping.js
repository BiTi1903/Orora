export const validShippingFee = (value) => Number.isSafeInteger(value) && value >= 0 && value <= 1_000_000_000;
export const freeShippingThreshold=settings=>settings?.freeAbove === undefined ? 400000 : settings.freeAbove;
export function shippingOffer(settings){
 const threshold=freeShippingThreshold(settings);
 return validShippingFee(threshold)?`Miễn phí giao hàng cho đơn trên ${threshold.toLocaleString("vi-VN")} đ tại khu vực được hỗ trợ.`:"";
}
const qualifies=(settings,subtotal)=>validShippingFee(freeShippingThreshold(settings)) && Number.isSafeInteger(subtotal) && subtotal>freeShippingThreshold(settings);
// Phí mặc định cho tỉnh/thành chưa nhập phí riêng (vd. đồng giá toàn quốc). null = không có: tỉnh chưa nhập phí thì chưa nhận đơn.
export const defaultShippingFee=settings=>validShippingFee(settings?.defaultFee)?settings.defaultFee:null;
// Đã có ít nhất một mức phí (mặc định, tỉnh/thành hoặc phường/xã) để bật tính ship.
export const hasShippingTariff=settings=>defaultShippingFee(settings)!==null||Object.values(settings?.provinces||{}).some(item=>validShippingFee(item?.fee)||Object.values(item?.wardFees||{}).some(validShippingFee));
// null means not quoted; zero explicitly means free shipping.
// Thứ tự ưu tiên: phí riêng phường/xã → phí chung tỉnh/thành → phí mặc định cho các tỉnh/thành còn lại.
export function shippingFeeFor(settings, provinceCode, wardCode, subtotal=null) {
  if (settings?.enabled !== true && provinceCode && wardCode && qualifies(settings,subtotal)) return {fee:0,reason:"Đơn đã đạt ngưỡng miễn phí vận chuyển.",freeShipping:true};
  if (settings?.enabled !== true) return { fee: null, reason: "Phí giao hàng sẽ được xác nhận sau." };
  if (!provinceCode || !wardCode) return { fee: null, reason: "Chọn địa chỉ để tính phí giao hàng." };
  const province = settings.provinces?.[provinceCode];
  const override = province?.wardFees?.[wardCode];
  const fee = override !== undefined && override !== null ? override : validShippingFee(province?.fee) ? province.fee : defaultShippingFee(settings);
  if(validShippingFee(fee) && qualifies(settings,subtotal))return {fee:0,reason:"Đơn đã đạt ngưỡng miễn phí vận chuyển.",freeShipping:true,waivedFee:fee};
  return validShippingFee(fee) ? { fee, reason: "" } : { fee: null, reason: "Chưa có phí giao hàng cho địa chỉ này. Vui lòng liên hệ ORORA." };
}

// Trạng thái miễn phí ship theo tạm tính để form đặt hàng báo cho khách (kể cả khi chưa chọn địa chỉ). null = không có ngưỡng.
export function freeShippingProgress(settings,subtotal){
 const threshold=freeShippingThreshold(settings);
 if(!validShippingFee(threshold)||threshold<=0||!Number.isSafeInteger(subtotal))return null;
 return {threshold,reached:subtotal>threshold,remaining:Math.max(0,threshold+1-subtotal)};
}

export const SHIPPING_THRESHOLD_COPY = "Miễn phí giao hàng cho đơn trên {{threshold}} tại khu vực hỗ trợ";

export function shippingOfferTemplate(value) {
  // Upgrade the two previous defaults, preserving custom messages with {{amount}}.
  return typeof value !== "string" ||
    /^Mua thêm {{amount}} để được miễn phí (giao hàng|vận chuyển)$/.test(value)
    ? SHIPPING_THRESHOLD_COPY : value;
}

export function formatShippingOffer(template, progress, formatPrice) {
  return template.replaceAll("{{amount}}", formatPrice(progress.remaining))
    .replaceAll("{{threshold}}", formatPrice(progress.threshold));
}

export function shippingPolicy(enabled) {
  return enabled ? "Phí giao hàng được tính tự động theo Tỉnh/Thành phố và Phường/Xã trước khi quý khách xác nhận đặt đơn." : "Phí giao hàng sẽ được xác nhận sau.";
}


/** Cam kết giao hàng có thể tự lấy câu theo Cài đặt phí giao hàng (autoText). Cam kết cũ chưa chọn thì giữ cách cũ:
    tên FREESHIP hoặc loại Giao hàng có chữ "miễn phí" → tự lấy. Admin tắt autoText để dùng đúng nội dung tự nhập. */
export function policyUsesShippingText(item={}) {
 if(item.autoText===true)return true;
 if(item.autoText===false)return false;
 return /free\s*ship/i.test(item.title||"") || (item.kind==="shipping" && /miễn phí/i.test(item.content||""));
}
export function policyDescription(item,settings) {
 return policyUsesShippingText(item) ? shippingOffer(settings)||shippingPolicy(settings?.enabled) : item.content;
}
