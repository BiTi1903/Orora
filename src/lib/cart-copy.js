import {SHIPPING_THRESHOLD_COPY} from './shipping.js';
export const CART_STORAGE_KEY='orora-cart-v1';
export function readCartRows(){try{const saved=JSON.parse(localStorage.getItem(CART_STORAGE_KEY));return Array.isArray(saved)?saved.filter(r=>r&&typeof r.id==='string'&&typeof r.variantId==='string'&&Number.isInteger(r.quantity)&&r.quantity>0&&r.quantity<=20).slice(0,100):[];}catch{return [];}}
export const CART_COPY={title:'Giỏ hàng',add:'Thêm vào giỏ',empty:'Giỏ hàng đang trống.',shopNow:'Xem sản phẩm',remove:'Xóa',order:'Chi tiết',buyNow:'Mua ngay',total:'Tạm tính',shipping:'Chưa gồm phí giao hàng',choose:'Chọn dung tích',volume:'Dung tích',chooseHelp:'Chọn dung tích muốn đặt.',added:'Đã thêm vào giỏ',viewCart:'Xem giỏ',label:'Giỏ hàng',increase:'Tăng số lượng',decrease:'Giảm số lượng',quantity:'Số lượng'};

// Link trong email nhắc giỏ hàng: ?cart=id~variant~qty,... → gộp vào giỏ hiện có (giới hạn như giỏ thường).
export function cartRowsFromLink(search){
 try{
  const raw=new URLSearchParams(search).get('cart');
  if(!raw)return null;
  return raw.split(',').slice(0,50).flatMap(part=>{const [id,variantId='',qty]=part.split('~');const quantity=Number(qty);return /^[a-zA-Z0-9_-]{1,150}$/.test(id||'')&&/^[a-zA-Z0-9_-]{0,100}$/.test(variantId)&&Number.isInteger(quantity)&&quantity>0&&quantity<=20?[{id,variantId,quantity}]:[];});
 }catch{return null;}
}
export function mergeCartRows(current,incoming){
 const rows=[...current];
 for(const row of incoming){const found=rows.find(r=>r.id===row.id&&r.variantId===row.variantId);if(found)found.quantity=Math.max(found.quantity,row.quantity);else if(rows.length<100)rows.push({...row});}
 return rows.map(r=>({...r}));
}

// Chữ thanh miễn phí giao hàng trong giỏ (sửa trong Admin › Form giỏ hàng). {{amount}} = số tiền còn thiếu.
export const FREE_SHIP_COPY={freeShipRemaining:SHIPPING_THRESHOLD_COPY,freeShipReached:'Tuyệt! Đơn đã đạt mức miễn phí giao hàng 🎉',freeShipLabel:'Tiến độ miễn phí giao hàng'};
