import {toCss} from '../lib/typography';
import {cartToastSettings,cartToastStyle} from '../lib/cart-presentation';

// Thông báo "Đã thêm vào giỏ": ảnh nhỏ của sản phẩm, tên · dung tích và nút "Xem giỏ".
// Dùng chung cho trang thật (ShopCart) và khung xem trước trong Admin › Giỏ hàng.
export default function CartToast({notice,settings={},copy={},onViewCart,preview=false}){
 const options=cartToastSettings(settings),value=settings.toast||{};
 const image=options.thumbnail&&notice.image;
 const detail=[notice.name,notice.variant].filter(Boolean).join(' · ');
 const check=<span className="cart-toast-icon" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>;
 return <div className={`cart-toast${image?' has-thumb':''}${preview?' is-preview':''}`} style={cartToastStyle(settings)}>
  {image?<span className="cart-toast-media"><img src={notice.image} alt="" width="40" height="40" decoding="async"/>{check}</span>:check}
  <span className="cart-toast-body">
   <span className="cart-toast-text" style={toCss(value.titleStyle,{responsive:true})}>{copy.added}</span>
   {detail&&<span className="cart-toast-name" style={toCss(value.nameStyle,{responsive:true})}>{detail}</span>}
  </span>
  {options.viewCart&&<button type="button" className="cart-toast-action" onClick={onViewCart}>{copy.viewCart}</button>}
 </div>;
}
