import {toCss} from './typography.js';
import {loadContentFonts} from './font-loading.js';
// Kiểu chữ dòng báo miễn phí giao hàng (giỏ hàng và form đặt hàng). Mặc định Noto Serif 14px; Admin đổi được.
export const FREE_SHIP_TEXT_STYLE=Object.freeze({fontFamily:'"Noto Serif", serif',fontSize:14});
export function freeShipTextStyle(saved){
 return {...FREE_SHIP_TEXT_STYLE,...(saved&&typeof saved==='object'?saved:{})};
}
export function freeShipTextCss(saved){
 const style=freeShipTextStyle(saved);
 loadContentFonts({fontFamily:style.fontFamily});
 return toCss(style,{responsive:true});
}
