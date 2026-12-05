import {CART_COPY,FREE_SHIP_COPY} from '../../lib/cart-copy';
import {CART_BUTTON_FIELDS,CART_SELECTION_FIELDS,CART_TOAST_FIELDS} from '../../lib/cart-presentation';
import useProducts from '../../hooks/useProducts';
import {cdnSrc,THUMB} from '../../lib/image-cdn';
import {toCss} from '../../lib/typography';
import {freeShipTextCss,freeShipTextStyle} from '../../lib/free-ship-style';
import CartButton from '../../components/CartButton';
import CartSelectionDialog from '../../components/CartSelectionDialog';
import CartToast from '../../components/CartToast';
import { UnitNumber,SettingGroup,StyleTypographyBlock,ColorField} from './ui';

const previewOptions=[{id:'small',label:'180ml'},{id:'large',label:'220ml'}];
function NumberFields({fields,value,onChange}){
 return fields.map(([key,label,fallback,min,max])=><UnitNumber key={key} label={label} min={min} max={max} value={value[key]??fallback} onChange={event=>onChange({[key]:Number(event.target.value)})}/>);
}
export default function CartSettings({navbar,onChange}){
 const value=navbar.navStyles?.cart||{},button=value.navbarButton||{},popup=value.selectionPopup||{},checkoutBtn=value.checkoutButton||{};
 const patch=next=>onChange({navStyles:{...navbar.navStyles,cart:{...value,...next}}});
 const toast=value.toast||{},patchToast=next=>patch({toast:{...toast,...next}});
 const {products}=useProducts({raw:true}),sample=products.find(item=>item.image)||products[0];
 const toastCopy={added:value.copy?.added??CART_COPY.added,viewCart:value.copy?.viewCart??CART_COPY.viewCart};
 const patchButton=next=>patch({navbarButton:{...button,...next}}),patchPopup=next=>patch({selectionPopup:{...popup,...next}}),patchCheckoutBtn=next=>patch({checkoutButton:{...checkoutBtn,...next}});
 const copy=(key,label)=> <label className="builder-field" key={key}>{label}<input value={value.copy?.[key]??CART_COPY[key]} onChange={event=>patch({copy:{...value.copy,[key]:event.target.value}})}/></label>;
 const checkoutPreviewStyle={
  ...(checkoutBtn.background?{background:checkoutBtn.background}:{}),
  ...(checkoutBtn.borderColor?{borderColor:checkoutBtn.borderColor}:{}),
  ...(checkoutBtn.radius!=null?{borderRadius:`${Math.max(4,Math.min(28,Number(checkoutBtn.radius)||12))}px`}:{}),
  ...(checkoutBtn.height!=null?{minHeight:`${Math.max(40,Math.min(64,Number(checkoutBtn.height)||46))}px`}:{}),
  ...toCss(checkoutBtn.text,{responsive:true}),
 };
 return <>
  <SettingGroup title="Giỏ hàng trên navbar — desktop">
   <label><input type="checkbox" role="switch" checked={value.enabled!==false} onChange={event=>patch({enabled:event.target.checked})}/>Hiện giỏ hàng</label>
   {copy('label','Tên nút giỏ hàng')}
   <label><input type="checkbox" role="switch" checked={button.showIcon!==false} onChange={event=>patchButton({showIcon:event.target.checked})}/>Hiện icon giỏ hàng</label>
   <label><input type="checkbox" role="switch" checked={button.showCount!==false} onChange={event=>patchButton({showCount:event.target.checked})}/>Hiện số lượng trên nút</label>
   <label><input type="checkbox" role="switch" checked={value.countRoll!==false} onChange={event=>patch({countRoll:event.target.checked})}/>Số lượng lăn như đồng hồ đếm khi thêm/bớt (cả nút điện thoại và thanh điều hướng dưới)</label>
   <details><summary>Khung và kiểu chữ nút navbar</summary>
    <NumberFields fields={CART_BUTTON_FIELDS} value={button} onChange={patchButton}/>
    <ColorField label="Màu nền nút navbar" value={button.background||'#fffafc'} onChange={background=>patchButton({background})}/>
    <ColorField label="Màu viền nút navbar" value={button.borderColor||'#efd7e1'} onChange={borderColor=>patchButton({borderColor})}/>
    <StyleTypographyBlock title="Chữ nút giỏ hàng navbar" style={button.text||value.text||{}} onStyleChange={next=>patchButton({text:{...(button.text||value.text),...next}})}/>
   </details>
   <div data-admin-preview className="cart-button-preview" aria-label="Xem trước nút giỏ hàng navbar"><CartButton settings={value} count={2} inNavbar preview mobileLauncher={false} onClick={event=>event.preventDefault()}/></div>
  </SettingGroup>
  <SettingGroup title="Giỏ hàng trên đầu trang — điện thoại">
   <p className="builder-help">Nút tròn có icon và số lượng, nằm cạnh nút tìm kiếm. Tự ẩn khi đang bật thanh điều hướng dưới (vì thanh đó đã có giỏ).</p>
   <label><input type="checkbox" role="switch" checked={button.mobile!==false} onChange={event=>patchButton({mobile:event.target.checked})}/>Hiện nút giỏ trên đầu trang điện thoại</label>
   <UnitNumber label={"Kích thước nút (px)"} min={32} max={52} value={button.mobileSize??38} onChange={event=>patchButton({mobileSize:Number(event.target.value)})}/>
   <ColorField label="Màu nền nút" value={button.mobileBackground||'#ffffff'} onChange={mobileBackground=>patchButton({mobileBackground})}/>
   <ColorField label="Màu icon" value={button.mobileColor||'#3a1526'} onChange={mobileColor=>patchButton({mobileColor})}/>
   <ColorField label="Màu ô số lượng" value={button.badgeColor||'#b53c77'} onChange={badgeColor=>patchButton({badgeColor})}/>
   <div data-admin-preview className="cart-button-preview" aria-label="Xem trước nút giỏ hàng điện thoại">{button.mobile!==false?<CartButton settings={value} count={2} inNavbar preview mobilePreview onClick={event=>event.preventDefault()}/>:<span className="builder-help">Đang tắt</span>}</div>
  </SettingGroup>
  <SettingGroup title="Thông báo “Đã thêm vào giỏ”">
   <p className="builder-help">Hiện ở cuối màn hình sau khi khách thêm sản phẩm: ảnh nhỏ, tên · dung tích và nút mở giỏ.</p>
   {copy('added','Chữ thông báo')}
   <label><input type="checkbox" role="switch" checked={toast.thumbnail!==false} onChange={event=>patchToast({thumbnail:event.target.checked})}/>Hiện ảnh sản phẩm</label>
   <label><input type="checkbox" role="switch" checked={toast.viewCartButton!==false} onChange={event=>patchToast({viewCartButton:event.target.checked})}/>Hiện nút mở giỏ</label>
   {toast.viewCartButton!==false&&copy('viewCart','Chữ nút mở giỏ')}
   <NumberFields fields={CART_TOAST_FIELDS} value={toast} onChange={patchToast}/>
   <details><summary>Màu và kiểu chữ thông báo</summary>
    <ColorField label="Màu nền thông báo" value={toast.background||'#fff5f9'} onChange={background=>patchToast({background})}/>
    <ColorField label="Màu viền thông báo" value={toast.borderColor||'#ebc4d4'} onChange={borderColor=>patchToast({borderColor})}/>
    <ColorField label="Màu nền nút mở giỏ" value={toast.buttonBackground||'#ffffff'} onChange={buttonBackground=>patchToast({buttonBackground})}/>
    <ColorField label="Màu chữ nút mở giỏ" value={toast.buttonColor||value.accent||'#b8446d'} onChange={buttonColor=>patchToast({buttonColor})}/>
    <StyleTypographyBlock title="Chữ “Đã thêm vào giỏ”" style={toast.titleStyle||{}} onStyleChange={next=>patchToast({titleStyle:{...toast.titleStyle,...next}})}/>
    <StyleTypographyBlock title="Tên sản phẩm trong thông báo" style={toast.nameStyle||{}} onStyleChange={next=>patchToast({nameStyle:{...toast.nameStyle,...next}})}/>
   </details>
   <div data-admin-preview className="cart-toast-preview" aria-label="Xem trước thông báo đã thêm vào giỏ"><CartToast preview settings={value} copy={toastCopy} notice={{image:sample?.image?cdnSrc(sample.image,THUMB):'',name:sample?.name||'Nến thơm Hoa hồng',variant:'180ml'}} onViewCart={event=>event.preventDefault()}/></div>
  </SettingGroup>
  <SettingGroup title="Nút Mua ngay trong giỏ hàng">
   {copy('buyNow','Chữ nút Mua ngay')}
   <details><summary>Màu, khung và kiểu chữ nút Mua ngay</summary>
    <ColorField label="Màu nền nút Mua ngay" value={checkoutBtn.background||'#b8446d'} onChange={background=>patchCheckoutBtn({background})}/>
    <ColorField label="Màu viền nút Mua ngay" value={checkoutBtn.borderColor||'#b8446d'} onChange={borderColor=>patchCheckoutBtn({borderColor})}/>
    <UnitNumber label={"Bo góc nút Mua ngay (px)"} min={4} max={28} value={checkoutBtn.radius??12} onChange={event=>patchCheckoutBtn({radius:Number(event.target.value)})}/>
    <UnitNumber label={"Chiều cao nút Mua ngay (px)"} min={40} max={64} value={checkoutBtn.height??46} onChange={event=>patchCheckoutBtn({height:Number(event.target.value)})}/>
    <StyleTypographyBlock title="Kiểu chữ nút Mua ngay" style={checkoutBtn.text||{}} onStyleChange={next=>patchCheckoutBtn({text:{...checkoutBtn.text,...next}})}/>
   </details>
   <div data-admin-preview className="cart-checkout-preview" aria-label="Xem trước chân giỏ hàng và nút Mua ngay">
    <div className="cart-footer" style={toCss(value.text)}>
     <p className="cart-footer-summary">{value.copy?.shipping??CART_COPY.shipping}<br/>{value.copy?.total??CART_COPY.total}: <strong>400.000đ</strong></p>
     <button type="button" className="cart-checkout-btn" style={checkoutPreviewStyle} onClick={event=>event.preventDefault()}>{value.copy?.buyNow??CART_COPY.buyNow}</button>
    </div>
   </div>
  </SettingGroup>
  <SettingGroup title="Popup chọn dung tích — khung gọn">
   <details><summary>Nội dung và kích thước popup chọn dung tích</summary>
    {copy('choose','Tiêu đề chọn dung tích')}{copy('volume','Nhãn dung tích')}{copy('quantity','Nhãn số lượng')}{copy('add','Nút thêm vào giỏ')}
    <label><input type="checkbox" role="switch" checked={popup.showHelp===true} onChange={event=>patchPopup({showHelp:event.target.checked})}/>Hiện hướng dẫn chọn dung tích</label>
    {copy('chooseHelp','Hướng dẫn chọn dung tích')}
    <NumberFields fields={CART_SELECTION_FIELDS} value={popup} onChange={patchPopup}/>
    <ColorField label="Màu nền popup chọn dung tích" value={popup.background||'#fffafb'} onChange={background=>patchPopup({background})}/>
    <ColorField label="Màu viền popup chọn dung tích" value={popup.borderColor||'#efd7e1'} onChange={borderColor=>patchPopup({borderColor})}/>
    <StyleTypographyBlock title="Tiêu đề popup chọn dung tích" style={popup.heading||{}} onStyleChange={next=>patchPopup({heading:{...popup.heading,...next}})}/>
    <StyleTypographyBlock title="Chữ trong popup chọn dung tích" style={popup.text||{}} onStyleChange={next=>patchPopup({text:{...popup.text,...next}})}/>
    <StyleTypographyBlock title="Chữ nút thêm vào giỏ" style={popup.buttonText||{}} onStyleChange={next=>patchPopup({buttonText:{...popup.buttonText,...next}})}/>
   </details>
   <div data-admin-preview className="cart-selection-preview"><CartSelectionDialog preview settings={value} options={previewOptions}/></div>
  </SettingGroup>
  <SettingGroup title="Thanh miễn phí giao hàng trong giỏ">
   <label><input type="checkbox" role="switch" checked={value.freeShipBar!==false} onChange={event=>patch({freeShipBar:event.target.checked})}/>Hiện thanh tiến độ (tắt thì chỉ hiện dòng chữ)</label>
   <label><input type="checkbox" role="switch" checked={value.freeShipCelebrate!==false} onChange={event=>patch({freeShipCelebrate:event.target.checked})}/>Bung cánh hoa khi vừa đạt miễn phí giao hàng</label>
   {[['freeShipRemaining','Chữ khi chưa đạt (dùng {{amount}} cho số tiền còn thiếu)'],['freeShipReached','Chữ khi đã đạt']].map(([key,label])=><label className="builder-field" key={key}>{label}<input value={value.copy?.[key]??FREE_SHIP_COPY[key]} onChange={event=>patch({copy:{...value.copy,[key]:event.target.value}})}/></label>)}
   <ColorField label="Màu thanh" value={value.freeShipBarColor||'#b53c77'} onChange={freeShipBarColor=>patch({freeShipBarColor})}/>
   <ColorField label="Màu nền thanh" value={value.freeShipTrackColor||'#f6dde8'} onChange={freeShipTrackColor=>patch({freeShipTrackColor})}/>
   <StyleTypographyBlock title="Kiểu chữ dòng báo miễn phí giao hàng" style={freeShipTextStyle(value.freeShipText)} onStyleChange={next=>patch({freeShipText:{...freeShipTextStyle(value.freeShipText),...next}})}/>
   <div data-admin-preview className="cart-free-ship" style={{'--free-ship-bar':value.freeShipBarColor||undefined,'--free-ship-track':value.freeShipTrackColor||undefined}}>
    <p style={freeShipTextCss(value.freeShipText)}>{(value.copy?.freeShipRemaining??FREE_SHIP_COPY.freeShipRemaining).replace(/\{\{amount\}\}/g,'120.000 đ')}</p>
    <div className="cart-free-ship-track"><span style={{width:'70%'}}/></div>
   </div>
   <small className="builder-help">Mức miễn phí giao hàng chỉnh ở Admin › Giao hàng. Thanh chỉ hiện khi đã đặt mức miễn phí.</small>
  </SettingGroup>
  <SettingGroup title="Giỏ hàng — popup và nội dung chung">
   <details><summary>Hiệu ứng, nội dung và kiểu chữ trong giỏ</summary>
    <label><input type="checkbox" role="switch" checked={value.animation!==false} onChange={event=>patch({animation:event.target.checked})}/>Hiệu ứng bay và nảy vào giỏ</label>
    {value.animation!==false&&<UnitNumber label={"Thời gian bay vào giỏ (ms)"} min={400} max={1200} step={50} value={Math.max(400,Math.min(1200,Number(value.flyDuration)||750))} onChange={event=>patch({flyDuration:Number(event.target.value)})}/>}
    {value.animation!==false&&<label><input type="checkbox" role="switch" checked={value.flySparkle!==false} onChange={event=>patch({flySparkle:event.target.checked})}/>Lấp lánh ở nút giỏ khi sản phẩm bay tới</label>}
    <label><input type="checkbox" role="switch" checked={value.popupAnimation!==false} onChange={event=>patch({popupAnimation:event.target.checked})}/>Mở giỏ hàng từ nút giỏ hàng</label>
    <label className="builder-field">Giỏ hàng trên máy tính mở kiểu<select value={value.desktopPlacement==='right'?'right':'bottom'} onChange={event=>patch({desktopPlacement:event.target.value})}><option value="bottom">Bật từ dưới lên (như điện thoại)</option><option value="right">Trượt từ mép phải</option></select></label>
    <UnitNumber label={"Thời gian mở giỏ (ms)"} min={200} max={700} step={20} value={Math.max(200,Math.min(700,Number(value.popupDuration)||420))} onChange={event=>patch({popupDuration:Number(event.target.value)})}/>
    <ColorField label="Màu nhấn giỏ hàng" value={value.accent||'#b8446d'} onChange={accent=>patch({accent})}/>
    {Object.entries(CART_COPY).filter(([key])=>!['label','buyNow','choose','volume','quantity','add','chooseHelp','added','viewCart'].includes(key)).map(([key,fallback])=>copy(key,fallback))}
    <StyleTypographyBlock title="Chữ trong giỏ hàng" style={value.text||{}} onStyleChange={next=>patch({text:{...value.text,...next}})}/>
   </details>
  </SettingGroup>
 </>;
}
