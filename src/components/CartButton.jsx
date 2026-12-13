import {useStorefrontTranslate} from "../lib/i18n";
import ButtonIcon from "./ButtonIcon";
import RollingCount from "./RollingCount";
import {CART_COPY} from '../lib/cart-copy';
import {cartButtonStyle} from '../lib/cart-presentation';
import '../styles/shop-cart.css';
export default function CartButton({settings={},count=0,inNavbar=false,onClick,preview=false,className="",mobilePreview=false,mobileLauncher=true}) {
 const tr = useStorefrontTranslate({preview});
  if(settings.enabled===false)return null;
 const label=tr(settings.copy?.label||CART_COPY.label);
 // Phone: the same button turns into a round icon in the top navbar (Admin: navbarButton.mobile).
 const mobile=mobileLauncher&&inNavbar&&settings.navbarButton?.mobile!==false;
 const badge=mobile&&count>0&&settings.navbarButton?.showCount!==false?(count>99?'99+':String(count)):undefined;
 // Số trong giỏ lăn như đồng hồ đếm khi thêm/bớt (Admin: Giỏ hàng › Số lượng lăn).
 const roll=settings.countRoll!==false;
 return <button type="button" className={`desktop-cart${inNavbar?' is-in-navbar':''}${mobile?' is-mobile-launcher':''}${mobilePreview?' is-mobile-preview':''} ${className}`} data-cart-target={preview?undefined:''} onClick={onClick} aria-label={label} data-builder-key={preview?'navCart':undefined} data-cart-badge={badge} style={{...cartButtonStyle(settings),...cartMobileStyle(settings)}}>{(settings.navbarButton?.showIcon!==false||mobile)&&<ButtonIcon name="navbarCart" defaultSize={20} allowHidden={false}/>}<span>{label}{settings.navbarButton?.showCount!==false&&<> (<RollingCount value={count} enabled={roll}/>)</>}</span>{badge&&<span className="cart-badge" aria-hidden="true"><RollingCount value={badge} enabled={roll}/></span>}</button>;
}
function cartMobileStyle(settings){
 const value=settings.navbarButton||{};
 return {'--cart-mobile-size':`${Math.max(32,Math.min(52,Number(value.mobileSize)||38))}px`,...(value.mobileBackground?{'--cart-mobile-bg':value.mobileBackground}:{}),...(value.mobileColor?{'--cart-mobile-color':value.mobileColor}:{}),...(value.badgeColor?{'--cart-badge-bg':value.badgeColor}:{})};
}
