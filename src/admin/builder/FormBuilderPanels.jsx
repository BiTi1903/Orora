import {banks,resolveBank} from '../../lib/vietqr';
import {CART_COPY} from '../../lib/cart-copy';
import {CART_MODAL_FIELDS} from '../../lib/cart-presentation';
import {CHECKOUT_COPY,CHECKOUT_RECEIPT_COPY,CHECKOUT_FRAME_FIELDS,CHECKOUT_EXTRA_FIELDS,RECEIPT_FRAME_FIELDS} from '../../lib/checkout-presentation';
import { NumberFields,UnitNumber,SettingGroup,StyleTypographyBlock,ColorField} from './ui';
import {freeShipTextStyle} from '../../lib/free-ship-style';
import {InspectorGroup} from './Inspector';
import CartSettings from './CartSettings';

function cartCopyField(cart,patch){
 return (key,label)=>(
  <label className="builder-field" key={key}>
   {label}
   <input value={cart.copy?.[key]??CART_COPY[key]} onChange={event=>patch({copy:{...cart.copy,[key]:event.target.value}})}/>
  </label>
 );
}

export function CartFormSettings({selected,navbar,onChange}){
 const cart=navbar.navStyles?.cart||{};
 const patch=next=>onChange({navStyles:{...navbar.navStyles,cart:{...cart,...next}}});
 const copyField=cartCopyField(cart,patch);
 const patchBtn=(field,next)=>patch({[field]:{...(cart[field]||{}),...next}});

 if(selected==='cartTitle'){
  return <>
   <SettingGroup title="Tiêu đề giỏ hàng">
    {copyField('title','Tiêu đề giỏ hàng')}
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ tiêu đề giỏ hàng" style={cart.headingStyle||{}} onStyleChange={next=>patch({headingStyle:{...cart.headingStyle,...next}})}/>
  </>;
 }
 if(selected==='cartClose'){
  return <SettingGroup title="Nút đóng ×">
   <ColorField label="Màu dấu × đóng" value={cart.closeColor||cart.accent||'#b8446d'} onChange={closeColor=>patch({closeColor})}/>
   <ColorField label="Màu nền nút đóng" value={cart.closeBackground||'#ffffff'} onChange={closeBackground=>patch({closeBackground})}/>
   <ColorField label="Màu viền nút đóng" value={cart.closeBorderColor||'#efd7e1'} onChange={closeBorderColor=>patch({closeBorderColor})}/>
  </SettingGroup>;
 }
 if(selected==='cartImage'){
  return <SettingGroup title="Khung ảnh sản phẩm">
   <NumberFields fields={[CART_MODAL_FIELDS[3]]} value={cart} onChange={patch}/>
  </SettingGroup>;
 }
 if(selected==='cartItemName'){
  return <StyleTypographyBlock title="Kiểu chữ tên sản phẩm" style={cart.itemNameStyle||{}} onStyleChange={next=>patch({itemNameStyle:{...cart.itemNameStyle,...next}})}/>;
 }
 if(selected==='cartItemVariant'){
  return <StyleTypographyBlock title="Kiểu chữ dung tích / phân loại" style={cart.itemVariantStyle||{}} onStyleChange={next=>patch({itemVariantStyle:{...cart.itemVariantStyle,...next}})}/>;
 }
 if(selected==='cartItemPrice'){
  return <StyleTypographyBlock title="Kiểu chữ giá sản phẩm" style={cart.itemPriceStyle||{}} onStyleChange={next=>patch({itemPriceStyle:{...cart.itemPriceStyle,...next}})}/>;
 }
 if(selected==='cartQty'){
  return <SettingGroup title="Khung chọn số lượng">
   <NumberFields fields={[CART_MODAL_FIELDS[4]]} value={cart} onChange={patch}/>
   <ColorField label="Màu nền ô số lượng" value={cart.quantityBackground||'#ffffff'} onChange={quantityBackground=>patch({quantityBackground})}/>
   <ColorField label="Màu viền ô số lượng" value={cart.quantityBorderColor||'#efd7e1'} onChange={quantityBorderColor=>patch({quantityBorderColor})}/>
   <ColorField label="Màu chữ / dấu +/-" value={cart.quantityTextColor||cart.accent||'#b8446d'} onChange={quantityTextColor=>patch({quantityTextColor})}/>
  </SettingGroup>;
 }
 if(selected==='cartRemove'){
  const removeBtn=cart.removeButton||{};
  return <>
   <SettingGroup title="Nút Xóa">
    {copyField('remove','Chữ nút Xóa')}
    <ColorField label="Màu nền nút Xóa" value={removeBtn.background||'#fff5f9'} onChange={background=>patchBtn('removeButton',{background})}/>
    <ColorField label="Màu viền nút Xóa" value={removeBtn.borderColor||'#efd7e1'} onChange={borderColor=>patchBtn('removeButton',{borderColor})}/>
    <UnitNumber label={"Bo góc nút Xóa (px)"} min={0} max={28} value={removeBtn.radius??10} onChange={event=>patchBtn('removeButton',{radius:Number(event.target.value)})}/>
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ nút Xóa" style={removeBtn.text||{}} onStyleChange={next=>patchBtn('removeButton',{text:{...removeBtn.text,...next}})}/>
  </>;
 }
 if(selected==='cartDetail'){
  const detailBtn=cart.detailButton||{};
  return <>
   <SettingGroup title="Nút Chi tiết">
    {copyField('order','Chữ nút Chi tiết')}
    <ColorField label="Màu nền nút Chi tiết" value={detailBtn.background||'#fff5f9'} onChange={background=>patchBtn('detailButton',{background})}/>
    <ColorField label="Màu viền nút Chi tiết" value={detailBtn.borderColor||'#efd7e1'} onChange={borderColor=>patchBtn('detailButton',{borderColor})}/>
    <UnitNumber label={"Bo góc nút Chi tiết (px)"} min={0} max={28} value={detailBtn.radius??10} onChange={event=>patchBtn('detailButton',{radius:Number(event.target.value)})}/>
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ nút Chi tiết" style={detailBtn.text||{}} onStyleChange={next=>patchBtn('detailButton',{text:{...detailBtn.text,...next}})}/>
  </>;
 }
 if(selected==='cartShipping'){
  return <>
   <SettingGroup title="Chú thích phí giao hàng">
    {copyField('shipping','Chú thích phí giao hàng')}
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ chú thích phí giao hàng" style={cart.shippingNoteStyle||{}} onStyleChange={next=>patch({shippingNoteStyle:{...cart.shippingNoteStyle,...next}})}/>
  </>;
 }
 if(selected==='cartTotal'){
  return <>
   <SettingGroup title="Dòng Tạm tính">
    {copyField('total','Nhãn tạm tính')}
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ dòng Tạm tính" style={cart.totalStyle||{}} onStyleChange={next=>patch({totalStyle:{...cart.totalStyle,...next}})}/>
  </>;
 }
 const checkoutBtn=cart.checkoutButton||{};
 return <>
  <SettingGroup title="Nút Mua ngay trong giỏ hàng">
   {copyField('buyNow','Chữ nút Mua ngay')}
   <ColorField label="Màu nền nút Mua ngay" value={checkoutBtn.background||'#b8446d'} onChange={background=>patchBtn('checkoutButton',{background})}/>
   <ColorField label="Màu viền nút Mua ngay" value={checkoutBtn.borderColor||'#b8446d'} onChange={borderColor=>patchBtn('checkoutButton',{borderColor})}/>
   <UnitNumber label={"Bo góc nút Mua ngay (px)"} min={4} max={28} value={checkoutBtn.radius??12} onChange={event=>patchBtn('checkoutButton',{radius:Number(event.target.value)})}/>
   <UnitNumber label={"Chiều cao nút Mua ngay (px)"} min={40} max={64} value={checkoutBtn.height??46} onChange={event=>patchBtn('checkoutButton',{height:Number(event.target.value)})}/>
  </SettingGroup>
  <StyleTypographyBlock title="Kiểu chữ nút Mua ngay" style={checkoutBtn.text||{}} onStyleChange={next=>patchBtn('checkoutButton',{text:{...checkoutBtn.text,...next}})}/>
 </>;
}

export function CartFormSectionSettings({navbar,onChange}){
 const cart=navbar.navStyles?.cart||{};
 const patch=next=>onChange({navStyles:{...navbar.navStyles,cart:{...cart,...next}}});
 const copyField=cartCopyField(cart,patch);
 return <>
  <InspectorGroup title="Khung & màu sắc giỏ hàng">
   <SettingGroup title="Khung hộp thoại">
    <label><input type="checkbox" role="switch" checked={cart.enabled!==false} onChange={event=>patch({enabled:event.target.checked})}/>Hiện giỏ hàng trên website</label>
    <NumberFields fields={CART_MODAL_FIELDS.slice(0,3)} value={cart} onChange={patch}/>
    <label className="builder-field">Giỏ hàng trên máy tính mở kiểu<select value={cart.desktopPlacement==='bottom'?'bottom':'right'} onChange={event=>patch({desktopPlacement:event.target.value})}><option value="bottom">Bật từ dưới lên (như điện thoại)</option><option value="right">Trượt từ mép phải</option></select></label>
    <ColorField label="Màu nền hộp thoại" value={cart.modalBackground||'#ffffff'} onChange={modalBackground=>patch({modalBackground})}/>
    <ColorField label="Màu nền thanh tiêu đề" value={cart.headerBackground||cart.modalBackground||'#ffffff'} onChange={headerBackground=>patch({headerBackground})}/>
    <ColorField label="Màu viền hộp thoại" value={cart.modalBorderColor||'#efd7e1'} onChange={modalBorderColor=>patch({modalBorderColor})}/>
    <ColorField label="Màu đường kẻ phân cách" value={cart.dividerColor||'#efd7e1'} onChange={dividerColor=>patch({dividerColor})}/>
    <ColorField label="Màu nhấn chung" value={cart.accent||'#b8446d'} onChange={accent=>patch({accent})}/>
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ chung trong giỏ hàng" style={cart.text||{}} onStyleChange={next=>patch({text:{...cart.text,...next}})}/>
  </InspectorGroup>
  <InspectorGroup title="Hiệu ứng mở giỏ & thông báo">
   <SettingGroup title="Hiệu ứng & giỏ trống">
    <label><input type="checkbox" role="switch" checked={cart.animation!==false} onChange={event=>patch({animation:event.target.checked})}/>Hiệu ứng bay và nảy vào giỏ</label>
    <label><input type="checkbox" role="switch" checked={cart.popupAnimation!==false} onChange={event=>patch({popupAnimation:event.target.checked})}/>Mở giỏ hàng từ nút giỏ hàng</label>
    <UnitNumber label={"Thời gian mở giỏ (ms)"} min={200} max={700} step={20} value={Math.max(200,Math.min(700,Number(cart.popupDuration)||420))} onChange={event=>patch({popupDuration:Number(event.target.value)})}/>
    {copyField('empty','Chữ khi giỏ hàng trống')}
    {copyField('shopNow','Nút Xem sản phẩm khi giỏ trống')}
    {copyField('added','Thông báo đã thêm vào giỏ')}
   </SettingGroup>
  </InspectorGroup>
  <InspectorGroup title="Nút giỏ hàng trên navbar & popup chọn dung tích">
   <CartSettings navbar={navbar} onChange={onChange}/>
  </InspectorGroup>
 </>;
}

export function OrderFormBuilderSettings({selected,productDetail,onChange}){
 const value=productDetail.purchaseOptions||{};
 const patch=next=>onChange({purchaseOptions:{...value,...next}});
 const labelField=(key,label,rows=1)=>(
  <label className="builder-field" key={key}>
   {label}
   {rows>1
    ?<textarea rows={rows} value={value.formLabels?.[key]??CHECKOUT_COPY[key]} onChange={event=>patch({formLabels:{...value.formLabels,[key]:event.target.value}})}/>
    :<input value={value.formLabels?.[key]??CHECKOUT_COPY[key]} onChange={event=>patch({formLabels:{...value.formLabels,[key]:event.target.value}})}/>}
  </label>
 );

 if(selected==='ofTitle'){
  return <>
   <SettingGroup title="Tiêu đề hộp thoại">
   <p className="builder-help">Chỉnh viền, màu và nút tại phần nhắc chưa thanh toán của biên lai.</p>
   {labelField('checkoutClosed','Thông báo ngừng nhận đơn trong giỏ hàng và form')}
   {labelField('discardTitle','Câu hỏi khi đang nhập đơn')}
   {labelField('keepEditing','Nút tiếp tục nhập')}
   {labelField('discardForm','Nút xác nhận đóng')}
    {labelField('title','Tiêu đề hộp thoại')}
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ tiêu đề chính" style={value.formTitleStyle||value.formHeadingStyle||{}} onStyleChange={next=>patch({formTitleStyle:{...(value.formTitleStyle||value.formHeadingStyle),...next}})}/>
  </>;
 }
 if(selected==='ofClose'){
  return <SettingGroup title="Nút đóng ×">
   <ColorField label="Màu dấu × đóng" value={value.closeColor||value.accentColor||'#b8446d'} onChange={closeColor=>patch({closeColor})}/>
   <ColorField label="Màu nền nút đóng" value={value.closeBackground||'#ffffff'} onChange={closeBackground=>patch({closeBackground})}/>
   <ColorField label="Màu viền nút đóng" value={value.closeBorderColor||'#efd7e1'} onChange={closeBorderColor=>patch({closeBorderColor})}/>
  </SettingGroup>;
 }
 if(selected==='ofProductName'){
  return <StyleTypographyBlock title="Kiểu chữ tên sản phẩm" style={value.productNameStyle||{}} onStyleChange={next=>patch({productNameStyle:{...value.productNameStyle,...next}})}/>;
 }
 if(selected==='ofIntro'){
  return <>
   <SettingGroup title="Lời hướng dẫn đầu form">
    {labelField('intro','Lời hướng dẫn')}
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ lời hướng dẫn & chú thích" style={value.helpTextStyle||{}} onStyleChange={next=>patch({helpTextStyle:{...value.helpTextStyle,...next}})}/>
  </>;
 }
 if(selected==='ofPrice'){
  return <>
   <SettingGroup title="Khung nhãn giá">
    <ColorField label="Màu nền nhãn giá" value={value.pricePillBackground||'#f8e4ec'} onChange={pricePillBackground=>patch({pricePillBackground})}/>
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ giá sản phẩm" style={value.pricePillStyle||{}} onStyleChange={next=>patch({pricePillStyle:{...value.pricePillStyle,...next}})}/>
  </>;
 }
 if(selected==='ofSelection'){
  return <>
   <SettingGroup title="Chọn dung tích & số lượng">
    {labelField('volumeLabel','Nhãn dung tích')}
    {labelField('quantityLabel','Nhãn số lượng')}
    <ColorField label="Màu nhấn nút đang chọn" value={value.accentColor||'#b8446d'} onChange={accentColor=>patch({accentColor})}/>
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ dung tích & số lượng" style={value.selectionStyle||{}} onStyleChange={next=>patch({selectionStyle:{...value.selectionStyle,...next}})}/>
  </>;
 }
 if(selected==='ofRecipientHeading'){
  return <>
   <SettingGroup title="Tiêu đề Thông tin người nhận">
    {labelField('recipientHeading','Tiêu đề khối')}
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ tiêu đề các khối mục" style={value.formHeadingStyle||{}} onStyleChange={next=>patch({formHeadingStyle:{...value.formHeadingStyle,...next}})}/>
  </>;
 }
 if(selected==='ofRecipientFields'){
  return <>
   <SettingGroup title="Các ô Thông tin người nhận">
    {labelField('nameLabel','Nhãn Họ và tên')}
    {labelField('namePlaceholder','Chữ gợi ý Họ và tên')}
    {labelField('phoneLabel','Nhãn Số điện thoại')}
    {labelField('phonePlaceholder','Chữ gợi ý Số điện thoại')}
    {labelField('emailLabel','Nhãn Email')}
    {labelField('emailPlaceholder','Chữ gợi ý Email')}
    {labelField('cartReminderNotice','Dòng báo nhắc giỏ hàng dưới ô Email (khi bật nhắc giỏ hàng)',2)}
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ nhãn & ô nhập" style={value.formTextStyle||{}} onStyleChange={next=>patch({formTextStyle:{...value.formTextStyle,...next}})}/>
  </>;
 }
 if(selected==='ofAddressHeading'){
  return <>
   <SettingGroup title="Tiêu đề Địa chỉ giao hàng">
    {labelField('addressHeading','Tiêu đề khối')}
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ tiêu đề các khối mục" style={value.formHeadingStyle||{}} onStyleChange={next=>patch({formHeadingStyle:{...value.formHeadingStyle,...next}})}/>
  </>;
 }
 if(selected==='ofAddressFields'){
  return <>
   <SettingGroup title="Các ô Địa chỉ giao hàng">
    {labelField('provinceLabel','Nhãn Tỉnh / Thành phố')}
    {labelField('provincePlaceholder','Chữ gợi ý Tỉnh / Thành phố')}
    {labelField('wardLabel','Nhãn Phường / Xã')}
    {labelField('wardPlaceholder','Chữ gợi ý Phường / Xã')}
    {labelField('addressDetailLabel','Nhãn Số nhà, tên đường')}
    {labelField('addressDetailPlaceholder','Chữ gợi ý Số nhà, tên đường')}
    {labelField('addressHint','Chú thích tính phí giao hàng')}
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ chú thích nhỏ" style={value.helpTextStyle||{}} onStyleChange={next=>patch({helpTextStyle:{...value.helpTextStyle,...next}})}/>
  </>;
 }
 if(selected==='ofPaymentHeading'){
  return <>
   <SettingGroup title="Tiêu đề Thanh toán">
    {labelField('paymentHeading','Tiêu đề khối')}
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ tiêu đề các khối mục" style={value.formHeadingStyle||{}} onStyleChange={next=>patch({formHeadingStyle:{...value.formHeadingStyle,...next}})}/>
  </>;
 }
 if(selected==='ofPaymentFields'){
  return <>
   <SettingGroup title="Phương thức thanh toán & Ghi chú">
    {labelField('paymentMethodLabel','Nhãn Phương thức thanh toán')}
    {labelField('noteLabel','Nhãn mở phần ghi chú')}
    {labelField('noteFieldLabel','Nhãn ô nhập ghi chú')}
    {labelField('notePlaceholder','Chữ gợi ý ô ghi chú')}
   </SettingGroup>
   <SettingGroup title="Gói quà & thiệp lời nhắn">
    <label className="admin-check"><input type="checkbox" role="switch" checked={value.giftEnabled!==false} onChange={event=>patch({giftEnabled:event.target.checked})}/>Cho khách chọn gói quà và ghi lời nhắn</label>
    {labelField('giftLabel','Nhãn mở phần gói quà')}
    {labelField('giftWrapLabel','Chữ ô chọn gói quà')}
    {labelField('giftMessageLabel','Nhãn ô lời nhắn')}
    {labelField('giftMessagePlaceholder','Chữ gợi ý ô lời nhắn')}
    {labelField('giftHint','Dòng giải thích dưới ô')}
    <p className="builder-help">Miễn phí, không cộng vào tiền đơn. Đơn có gói quà hiện nhãn 🎁 và lời nhắn trong Admin › Đơn hàng.</p>
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ thẻ thanh toán & ghi chú" style={value.paymentOptionStyle||{}} onStyleChange={next=>patch({paymentOptionStyle:{...value.paymentOptionStyle,...next}})}/>
  </>;
 }
 if(selected==='ofSummary'){
  return <>
   <SettingGroup title="Tóm tắt phí giao & tổng tiền">
    {labelField('shippingFeeLabel','Nhãn Phí giao hàng')}
    {labelField('shippingUnknownLabel','Chữ khi chưa chọn địa chỉ')}
    {labelField('shippingFreeLabel','Chữ ở dòng phí giao khi được miễn phí')}
   </SettingGroup>
   <SettingGroup title="Báo miễn phí vận chuyển">
    <p className="builder-help" data-spacing="flush">Hiện trên dòng Tạm tính khi tạm tính vượt ngưỡng miễn phí trong Phí vận chuyển. Xoá trắng ô chữ để ẩn dòng đó.</p>
    {labelField('freeShipReachedLabel','Chữ khi đơn đã được miễn phí vận chuyển')}
    {labelField('freeShipRemainingLabel','Chữ khi chưa đạt ngưỡng ({{threshold}} là ngưỡng, {{amount}} là số tiền còn thiếu)')}
    <p className="builder-help" data-spacing="flush">Xem trước: chọn "Giao hàng" ở khung xem trước để đổi giữa chưa đạt ngưỡng và đã miễn phí.</p>
    <ColorField label="Màu nền khi chưa đạt ngưỡng" value={value.freeShipPendingBackground||'#fbeff4'} onChange={freeShipPendingBackground=>patch({freeShipPendingBackground})}/>
    <ColorField label="Màu chữ khi chưa đạt ngưỡng" value={value.freeShipPendingColor||value.accentColor||'#a2396b'} onChange={freeShipPendingColor=>patch({freeShipPendingColor})}/>
    <ColorField label="Màu nền khi đã miễn phí" value={value.freeShipBackground||'#eaf6ee'} onChange={freeShipBackground=>patch({freeShipBackground})}/>
    <ColorField label="Màu chữ khi đã miễn phí và chữ Miễn phí" value={value.freeShipColor||'#1f6b3f'} onChange={freeShipColor=>patch({freeShipColor})}/>
    <UnitNumber label="Bo góc khung dòng báo (px)" min={0} max={30} value={value.freeShipRadius??13} onChange={event=>patch({freeShipRadius:Number(event.target.value)})}/>
    <UnitNumber label="Đệm trên/dưới (px)" min={0} max={30} value={value.freeShipPaddingY??11} onChange={event=>patch({freeShipPaddingY:Number(event.target.value)})}/>
    <UnitNumber label="Đệm trái/phải (px)" min={0} max={40} value={value.freeShipPaddingX??14} onChange={event=>patch({freeShipPaddingX:Number(event.target.value)})}/>
    <UnitNumber label="Vạch màu bên trái khi đã miễn phí (px, 0 = ẩn)" min={0} max={8} value={value.freeShipBorderWidth??3} onChange={event=>patch({freeShipBorderWidth:Number(event.target.value)})}/>
    <StyleTypographyBlock title="Kiểu chữ dòng báo miễn phí vận chuyển" style={freeShipTextStyle(value.freeShipText)} onStyleChange={next=>patch({freeShipText:{...freeShipTextStyle(value.freeShipText),...next}})}/>
   </SettingGroup>
   <SettingGroup title="Nhãn mã quà và tổng tiền">
    {labelField('promotionLabel','Nhãn mã quà')}{labelField('promotionApply','Nút áp dụng mã')}{labelField('promotionSavings','Nhãn số tiền tiết kiệm')}
    {labelField('subtotalPendingLabel','Nhãn tổng khi chưa có phí ship')}
    {labelField('totalLabel','Nhãn Tổng thanh toán')}
    {labelField('codPaymentHint','Chú thích khi chọn COD',2)}
    {labelField('bankPaymentHint','Chú thích khi chọn Chuyển khoản',2)}
    <ColorField label="Màu nền khung tổng tiền" value={value.summaryBackground||'#faf8f9'} onChange={summaryBackground=>patch({summaryBackground})}/>
    <ColorField label="Màu viền khung tổng tiền" value={value.summaryBorderColor||'#ece4e8'} onChange={summaryBorderColor=>patch({summaryBorderColor})}/>
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ các dòng tóm tắt" style={value.summaryTextStyle||{}} onStyleChange={next=>patch({summaryTextStyle:{...value.summaryTextStyle,...next}})}/>
   <StyleTypographyBlock title="Kiểu chữ số tiền Tổng thanh toán" style={value.summaryTotalStyle||{}} onStyleChange={next=>patch({summaryTotalStyle:{...value.summaryTotalStyle,...next}})}/>
  </>;
 }
 if(selected==='ofConsent'){
  return <>
   <SettingGroup title="Ô tích đồng ý">
    {labelField('selectionEdit','Nút chỉnh lựa chọn')}{labelField('selectionDone','Nút thu gọn lựa chọn')}
    {labelField('policyLink','Liên kết chính sách')}
    {labelField('marketingConsentText','Lời mời nhận tin',3)}
    {labelField('consentText','Nội dung câu đồng ý',3)}
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ câu đồng ý" style={value.consentStyle||{}} onStyleChange={next=>patch({consentStyle:{...value.consentStyle,...next}})}/>
  </>;
 }
 return <>
  <SettingGroup title="Nút Đặt hàng ngay">
   <label className="builder-field">Chữ nút gửi đơn<input maxLength={100} value={value.orderSubmitLabel??'Đặt hàng ngay'} onChange={event=>patch({orderSubmitLabel:event.target.value})}/></label>
   <label className="builder-field">Chữ khi đang đặt hàng<input maxLength={100} value={value.orderBusyLabel??'Đang đặt hàng…'} onChange={event=>patch({orderBusyLabel:event.target.value})}/></label>
   <label className="builder-field">Thông báo khi chờ quá lâu<textarea rows={2} maxLength={240} value={value.orderTimeoutLabel||''} placeholder="Chưa nhận được phản hồi. Bạn có thể thử gửi lại với cùng thông tin hoặc tra cứu đơn hàng để kiểm tra." onChange={event=>patch({orderTimeoutLabel:event.target.value})}/></label>
   <ColorField label="Màu nền nút Đặt hàng ngay" value={value.orderSubmitBackground||'#b8446d'} onChange={orderSubmitBackground=>patch({orderSubmitBackground})}/>
   <ColorField label="Màu viền nút Đặt hàng ngay" value={value.orderSubmitBorderColor||'#b8446d'} onChange={orderSubmitBorderColor=>patch({orderSubmitBorderColor})}/>
   <UnitNumber label={"Bo góc nút (px)"} min={0} max={32} value={value.orderSubmitRadius??14} onChange={event=>patch({orderSubmitRadius:Number(event.target.value)})}/>
   <UnitNumber label={"Chiều cao nút (px)"} min={36} max={68} value={value.orderSubmitHeight??48} onChange={event=>patch({orderSubmitHeight:Number(event.target.value)})}/>
  </SettingGroup>
  <StyleTypographyBlock title="Kiểu chữ nút Đặt hàng ngay" style={value.orderSubmitStyle||{}} onStyleChange={next=>patch({orderSubmitStyle:{...value.orderSubmitStyle,...next}})}/>
  <StyleTypographyBlock title="Kiểu chữ khi đang gửi đơn" style={value.loadingStyle||{}} onStyleChange={next=>patch({loadingStyle:{...value.loadingStyle,...next}})}/>
 </>;
}

export function OrderFormSectionSettings({productDetail,onChange}){
 const value=productDetail.purchaseOptions||{};
 const patch=next=>onChange({purchaseOptions:{...value,...next}});
 return <>
  <InspectorGroup title="Khung hộp thoại & màu sắc">
   <SettingGroup title="Khung form đặt hàng">
    <NumberFields fields={CHECKOUT_FRAME_FIELDS} value={value} onChange={patch}/>
    <ColorField label="Màu nền form đặt hàng" value={value.formBackground||'#fffafb'} onChange={formBackground=>patch({formBackground})}/>
    <ColorField label="Màu nền thanh tiêu đề" value={value.headerBackground||value.formBackground||'#fffafb'} onChange={headerBackground=>patch({headerBackground})}/>
    <ColorField label="Màu viền form đặt hàng" value={value.formBorderColor||'#efd7e1'} onChange={formBorderColor=>patch({formBorderColor})}/>
    <ColorField label="Màu nhấn chính" value={value.accentColor||'#b8446d'} onChange={accentColor=>patch({accentColor})}/>
   </SettingGroup>
  </InspectorGroup>
  <InspectorGroup title="Thẻ mục, ô nhập liệu & kiểu chữ chung">
   <SettingGroup title="Khung sản phẩm, thẻ mục & ô nhập">
    <NumberFields fields={CHECKOUT_EXTRA_FIELDS} value={value} onChange={patch}/>
    <ColorField label="Màu nền khung sản phẩm" value={value.productCardBackground||'#fff8fb'} onChange={productCardBackground=>patch({productCardBackground})}/>
    <ColorField label="Màu viền khung sản phẩm" value={value.productCardBorderColor||'#efd7e1'} onChange={productCardBorderColor=>patch({productCardBorderColor})}/>
    <ColorField label="Màu nền các khối mục" value={value.cardBackground||'#ffffff'} onChange={cardBackground=>patch({cardBackground})}/>
    <ColorField label="Màu viền các khối mục" value={value.cardBorderColor||'#efd7e1'} onChange={cardBorderColor=>patch({cardBorderColor})}/>
    <ColorField label="Màu nền ô nhập" value={value.inputBackground||'#ffffff'} onChange={inputBackground=>patch({inputBackground})}/>
    <ColorField label="Màu viền ô nhập" value={value.inputBorderColor||'#e5c8d5'} onChange={inputBorderColor=>patch({inputBorderColor})}/>
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ chung trong form" style={value.formTextStyle||{}} onStyleChange={next=>patch({formTextStyle:{...value.formTextStyle,...next}})}/>
   <StyleTypographyBlock title="Kiểu chữ chú thích nhỏ" style={value.helpTextStyle||{}} onStyleChange={next=>patch({helpTextStyle:{...value.helpTextStyle,...next}})}/>
  </InspectorGroup>
 </>;
}

export function OrderSuccessBuilderSettings({selected,productDetail,onChange}){
 const value=productDetail.purchaseOptions||{};
 const patch=next=>onChange({purchaseOptions:{...value,...next}});
 const field=(key,label,rows=1)=>(
  <label className="builder-field" key={key}>
   {label}
   {rows>1
    ?<textarea rows={rows} value={value[key]??CHECKOUT_RECEIPT_COPY[key]} onChange={event=>patch({[key]:event.target.value})}/>
    :<input value={value[key]??CHECKOUT_RECEIPT_COPY[key]} onChange={event=>patch({[key]:event.target.value})}/>}
  </label>
 );

 if(selected==='osLeave'){
  const minutes=Number.isInteger(Number(value.unpaidCancelMinutes))?Number(value.unpaidCancelMinutes):60;
  const leaveFrame=value.receiptLeaveFrame||{};
  const patchLeave=next=>patch({receiptLeaveFrame:{...leaveFrame,...next}});
  return <>
   <SettingGroup title="Nhắc khi khách thoát lúc chưa thanh toán">
    <p className="builder-help">Hiện khi khách bấm Đóng/× trên màn hình chuyển khoản mà chưa thanh toán. Khách chọn Tiếp tục thanh toán hoặc Hủy đơn (trả hàng về kho ngay). Dùng {'{{code}}'} cho mã đơn.</p>
    {field('leaveTitle','Tiêu đề')}
    {field('leaveBody','Nội dung nhắc',3)}
    {field('leaveContinue','Chữ nút Tiếp tục thanh toán')}
    {field('leaveCancel','Chữ nút Hủy đơn')}
    {field('leaveCancelled','Thông báo sau khi hủy',2)}
   </SettingGroup>
   <SettingGroup title="Tự hủy đơn chưa thanh toán (PayOS)">
    <label className="admin-check"><input type="checkbox" role="switch" checked={value.unpaidAutoCancel!==false} onChange={event=>patch({unpaidAutoCancel:event.target.checked})}/>Tự hủy và trả hàng về kho khi quá hạn</label>
    <UnitNumber label={"Hủy sau (phút, 15–1440)"} min={15} max={1440} value={minutes} onChange={event=>patch({unpaidCancelMinutes:Math.max(15,Math.min(1440,Math.round(Number(event.target.value)||60)))})}/>
    {field('receiptAutoCancelNote','Dòng báo hạn thanh toán (dùng {{minutes}})')}
    <p className="builder-help">Chỉ áp dụng đơn chuyển khoản qua PayOS (hệ thống tự biết khách đã trả tiền chưa). Trước khi hủy luôn hỏi PayOS; đã nhận tiền thì giữ đơn. Khách nhận email "Đơn đã hủy" (chỉnh ở Email › Thư tự động). Đơn VietQR tĩnh không tự hủy.</p>
   </SettingGroup>
   <SettingGroup title="Khung thông báo">
    <p className="builder-help">Kiểu khung và nút dùng chung cho nhắc đóng form và nhắc chưa thanh toán.</p>
    <ColorField label="Màu nền khung" value={leaveFrame.background||'#fff7fa'} onChange={background=>patchLeave({background})}/>
    <ColorField label="Màu viền khung" value={leaveFrame.borderColor||'#cf5984'} onChange={borderColor=>patchLeave({borderColor})}/>
    <NumberFields value={leaveFrame} onChange={patchLeave} fields={[['borderWidth','Độ dày viền (px)',2,0,6],['radius','Bo góc khung (px)',16,0,40],['padding','Khoảng đệm trong (px)',16,8,40],['titleSize','Cỡ chữ tiêu đề (px)',16,12,32]]}/>
    <label className="admin-check"><input type="checkbox" role="switch" checked={leaveFrame.shadow!==false} onChange={event=>patchLeave({shadow:event.target.checked})}/>Đổ bóng khung</label>
    <ColorField label="Màu tiêu đề" value={leaveFrame.titleColor||'#3a1526'} onChange={titleColor=>patchLeave({titleColor})}/>
    <ColorField label="Màu dòng báo hạn" value={leaveFrame.noteColor||'#81294d'} onChange={noteColor=>patchLeave({noteColor})}/>
   </SettingGroup>
   <SettingGroup title="Nút trong khung">
    <ColorField label="Nền nút Tiếp tục thanh toán" value={leaveFrame.continueBackground||'#b53c77'} onChange={continueBackground=>patchLeave({continueBackground})}/>
    <ColorField label="Chữ nút Tiếp tục thanh toán" value={leaveFrame.continueText||'#ffffff'} onChange={continueText=>patchLeave({continueText})}/>
    <ColorField label="Nền nút Hủy đơn" value={leaveFrame.cancelBackground||'#ffffff'} onChange={cancelBackground=>patchLeave({cancelBackground})}/>
    <ColorField label="Chữ nút Hủy đơn" value={leaveFrame.cancelText||'#81294d'} onChange={cancelText=>patchLeave({cancelText})}/>
    <ColorField label="Viền nút Hủy đơn" value={leaveFrame.cancelBorder||'#e7cdd8'} onChange={cancelBorder=>patchLeave({cancelBorder})}/>
    <NumberFields value={leaveFrame} onChange={patchLeave} fields={[['buttonRadius','Bo góc nút (px)',12,0,40],['buttonHeight','Chiều cao nút (px)',44,44,72]]}/>
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ khung nhắc" style={value.receiptLeaveStyle||{}} onStyleChange={next=>patch({receiptLeaveStyle:{...value.receiptLeaveStyle,...next}})}/>
  </>;
 }
 if(selected==='osTitle'){
  return <>
   <SettingGroup title="Tiêu đề hộp thoại đã đặt hàng">
    {field('receiptTitle','Tiêu đề hộp thoại')}
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ tiêu đề" style={value.receiptTitleStyle||{}} onStyleChange={next=>patch({receiptTitleStyle:{...value.receiptTitleStyle,...next}})}/>
  </>;
 }
 if(selected==='osCloseIcon'){
  return <SettingGroup title="Nút đóng ×">
   <ColorField label="Màu dấu × đóng" value={value.receiptCloseIconColor||value.receiptAccent||'#b8446d'} onChange={receiptCloseIconColor=>patch({receiptCloseIconColor})}/>
   <ColorField label="Màu nền nút đóng" value={value.receiptCloseIconBackground||'#ffffff'} onChange={receiptCloseIconBackground=>patch({receiptCloseIconBackground})}/>
   <ColorField label="Màu viền nút đóng" value={value.receiptCloseIconBorderColor||'#efd7e1'} onChange={receiptCloseIconBorderColor=>patch({receiptCloseIconBorderColor})}/>
  </SettingGroup>;
 }
 if(selected==='osCode'){
  return <>
   <SettingGroup title="Mã đơn hàng">
    {field('receiptCodeLabel','Nhãn mã đơn hàng')}
    <NumberFields fields={[RECEIPT_FRAME_FIELDS[3]]} value={value} onChange={patch}/>
    <ColorField label="Màu nền khung mã đơn" value={value.receiptBannerBackground||'#faf8f9'} onChange={receiptBannerBackground=>patch({receiptBannerBackground})}/>
    <ColorField label="Màu viền khung mã đơn" value={value.receiptBannerBorderColor||'#ece4e8'} onChange={receiptBannerBorderColor=>patch({receiptBannerBorderColor})}/>
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ nhãn Mã đơn" style={value.receiptCodeLabelStyle||{}} onStyleChange={next=>patch({receiptCodeLabelStyle:{...value.receiptCodeLabelStyle,...next}})}/>
   <StyleTypographyBlock title="Kiểu chữ mã đơn hàng" style={value.receiptCodeStyle||{}} onStyleChange={next=>patch({receiptCodeStyle:{...value.receiptCodeStyle,...next}})}/>
  </>;
 }
 if(selected==='osMessage'){
  return <>
   <SettingGroup title="Lời cảm ơn / Lời nhắn">
    <label className="builder-field">
     Lời nhắn cho đơn COD (để trống dùng lời nhắn mặc định từ máy chủ)
     <textarea rows={2} value={value.receiptMessage||''} placeholder="Cảm ơn bạn đã đặt hàng tại ORORA. Chúng tôi sẽ liên hệ xác nhận trong thời gian sớm nhất." onChange={event=>patch({receiptMessage:event.target.value})}/>
    </label>
    <label className="builder-field">
     Lời nhắn riêng cho đơn chuyển khoản (để trống dùng lời nhắn từ máy chủ)
     <textarea rows={2} value={value.receiptMessageTransfer||''} placeholder="Đã nhận đơn hàng. Vui lòng chuyển khoản theo thông tin bên dưới, ORORA sẽ tự xác nhận khi nhận được tiền." onChange={event=>patch({receiptMessageTransfer:event.target.value})}/>
    </label>
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ lời nhắn" style={value.receiptMessageStyle||{}} onStyleChange={next=>patch({receiptMessageStyle:{...value.receiptMessageStyle,...next}})}/>
  </>;
 }
 if(selected==='osContact'){
  return <>
   <SettingGroup title="Đơn COD — Xác nhận nhanh">
    {field('receiptContactLabel','Tiêu đề xác nhận nhanh')}
    {field('receiptContactHint','Chú thích xác nhận nhanh')}
    {field('receiptZaloLabel','Chữ nút Zalo')}
    {field('receiptFacebookLabel','Chữ nút Facebook')}
   </SettingGroup>
   <SettingGroup title="Đơn chuyển khoản — Liên hệ">
    {field('receiptContactLabelTransfer','Tiêu đề liên hệ')}
    {field('receiptContactHintTransfer','Chú thích liên hệ')}
    {field('receiptZaloLabelTransfer','Chữ nút Zalo')}
    {field('receiptFacebookLabelTransfer','Chữ nút Facebook')}
   </SettingGroup>
   <SettingGroup title="Khung liên hệ">
    <ColorField label="Màu nền khung xác nhận" value={value.receiptBackground||'#faf8f9'} onChange={receiptBackground=>patch({receiptBackground})}/>
    <ColorField label="Màu viền khung xác nhận" value={value.receiptActionsBorderColor||'#ece4e8'} onChange={receiptActionsBorderColor=>patch({receiptActionsBorderColor})}/>
    <ColorField label="Màu nền nút Zalo" value={value.receiptZaloBackground||'#0754bb'} onChange={receiptZaloBackground=>patch({receiptZaloBackground})}/>
    <ColorField label="Màu chữ nút Zalo" value={value.receiptZaloColor||'#ffffff'} onChange={receiptZaloColor=>patch({receiptZaloColor})}/>
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ khung xác nhận" style={value.receiptActionsTextStyle||{}} onStyleChange={next=>patch({receiptActionsTextStyle:{...value.receiptActionsTextStyle,...next}})}/>
  </>;
 }
 if(selected==='osSave'){
  return <>
   <SettingGroup title="Lưu ảnh đơn hàng">
    {field('receiptSaveLabel','Chữ nút lưu ảnh đơn')}
    {field('receiptSaveHint','Chú thích lưu ảnh đơn')}
    {field('receiptDownloadNote','Ghi chú phía dưới',3)}
    <ColorField label="Màu icon nút tải ảnh" value={value.receiptAccent||'#b8446d'} onChange={receiptAccent=>patch({receiptAccent})}/>
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ khung lưu ảnh đơn" style={value.receiptSaveTextStyle||{}} onStyleChange={next=>patch({receiptSaveTextStyle:{...value.receiptSaveTextStyle,...next}})}/>
  </>;
 }
 if(selected==='osDetails'){
  return <>
   <SettingGroup title="Thẻ Chi tiết đơn hàng">
    {field('receiptDetailsHeading','Tiêu đề Chi tiết đơn hàng')}
    {field('receiptProductLabel','Nhãn dòng Sản phẩm')}
    {field('receiptPaymentLabel','Nhãn dòng Thanh toán')}
    {field('receiptSubtotalLabel','Nhãn dòng Tiền sản phẩm')}
    {field('receiptShippingLabel','Nhãn dòng Phí giao hàng')}
    {field('receiptTotalLabel','Nhãn dòng Tổng thanh toán')}
    <NumberFields fields={[RECEIPT_FRAME_FIELDS[4]]} value={value} onChange={patch}/>
    <ColorField label="Màu nền thẻ chi tiết" value={value.receiptCardBackground||'#ffffff'} onChange={receiptCardBackground=>patch({receiptCardBackground})}/>
    <ColorField label="Màu viền thẻ chi tiết" value={value.receiptCardBorderColor||'#ece4e8'} onChange={receiptCardBorderColor=>patch({receiptCardBorderColor})}/>
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ tiêu đề thẻ" style={value.receiptCardHeadingStyle||{}} onStyleChange={next=>patch({receiptCardHeadingStyle:{...value.receiptCardHeadingStyle,...next}})}/>
   <StyleTypographyBlock title="Kiểu chữ nội dung chi tiết đơn" style={value.receiptBodyStyle||{}} onStyleChange={next=>patch({receiptBodyStyle:{...value.receiptBodyStyle,...next}})}/>
   <StyleTypographyBlock title="Kiểu chữ dòng Tổng thanh toán" style={value.receiptTotalStyle||{}} onStyleChange={next=>patch({receiptTotalStyle:{...value.receiptTotalStyle,...next}})}/>
  </>;
 }
 if(selected==='osRecipient'){
  return <>
   <SettingGroup title="Thẻ Thông tin người nhận">
    {field('receiptRecipientHeading','Tiêu đề Thông tin người nhận')}
    <NumberFields fields={[RECEIPT_FRAME_FIELDS[4]]} value={value} onChange={patch}/>
    <ColorField label="Màu nền thẻ" value={value.receiptCardBackground||'#ffffff'} onChange={receiptCardBackground=>patch({receiptCardBackground})}/>
    <ColorField label="Màu viền thẻ" value={value.receiptCardBorderColor||'#ece4e8'} onChange={receiptCardBorderColor=>patch({receiptCardBorderColor})}/>
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ tiêu đề thẻ" style={value.receiptCardHeadingStyle||{}} onStyleChange={next=>patch({receiptCardHeadingStyle:{...value.receiptCardHeadingStyle,...next}})}/>
   <StyleTypographyBlock title="Kiểu chữ nội dung người nhận" style={value.receiptRecipientStyle||value.receiptBodyStyle||{}} onStyleChange={next=>patch({receiptRecipientStyle:{...(value.receiptRecipientStyle||value.receiptBodyStyle),...next}})}/>
  </>;
 }
 if(selected==='osBank'){
  return <>
   <SettingGroup title="Thông tin chuyển khoản">
    {field('bankHeading','Tiêu đề khối chuyển khoản')}
    {field('receiptPaidTitle','Tiêu đề khi đã thanh toán')}
    {field('receiptPaidBody','Khi đã thanh toán · {{amount}} là số tiền, {{code}} là mã đơn',2)}
    {field('receiptUnderpaid','Khi chuyển thiếu tiền',2)}
    {field('receiptProcessing','Khi đang đối soát',2)}
    {field('receiptManual','Khi xác nhận thủ công',2)}
    {field('openMomoLabel','Chữ nút mở MoMo')}
    {field('openBankLabel','Chữ nút mở ngân hàng')}
    <label className="builder-field">Ngân hàng nhận tiền<select value={resolveBank(value.bankCode||value.bankName)?.bin||""} onChange={e=>{const bank=resolveBank(e.target.value);patch({bankCode:bank?.bin||"",bankName:bank?.name||""});}}><option value="">Chọn ngân hàng</option>{banks.map(bank=><option key={bank.bin} value={bank.bin}>{bank.name} · {bank.bin}</option>)}</select></label>
    {value.bankName&&!resolveBank(value.bankCode||value.bankName)&&<p>Đang hiển thị {value.bankName}. Chọn ngân hàng để tạo mã QR.</p>}
    {field('bankAccountNumber','Số tài khoản')}
    {field('bankAccountName','Tên chủ tài khoản')}
    {field('bankTransferNote','Mẫu nội dung chuyển khoản (dùng {{code}} cho mã đơn)')}
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ thông tin chuyển khoản" style={value.receiptBankTextStyle||{}} onStyleChange={next=>patch({receiptBankTextStyle:{...value.receiptBankTextStyle,...next}})}/>
  </>;
 }
 if(selected==='osNextSteps'){
  return <>
   <SettingGroup title="Khối Bước tiếp theo">
    {field('receiptNextStepsHeading','Tiêu đề Bước tiếp theo')}
    {field('receiptNextStepsBody','Nội dung — đơn COD',3)}
    {field('receiptNextStepsBodyTransfer','Nội dung — đơn chuyển khoản',3)}
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ Bước tiếp theo" style={value.receiptNextStepsStyle||{}} onStyleChange={next=>patch({receiptNextStepsStyle:{...value.receiptNextStepsStyle,...next}})}/>
  </>;
 }
 if(selected==='osEmailNote'){
  return <>
   <SettingGroup title="Ghi chú kiểm tra email">
    {field('receiptEmailNote','Nội dung ghi chú email',2)}
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ ghi chú email" style={value.receiptEmailNoteStyle||{}} onStyleChange={next=>patch({receiptEmailNoteStyle:{...value.receiptEmailNoteStyle,...next}})}/>
  </>;
 }
 if(selected==='osTracking'){
  return <>
   <SettingGroup title="Link Tra cứu trạng thái đơn">
    {field('receiptTrackingLabel','Chữ link tra cứu đơn')}
   </SettingGroup>
   <StyleTypographyBlock title="Kiểu chữ link tra cứu đơn" style={value.receiptTrackingStyle||{}} onStyleChange={next=>patch({receiptTrackingStyle:{...value.receiptTrackingStyle,...next}})}/>
  </>;
 }
 return <>
  <SettingGroup title="Nút Đóng">
   {field('receiptCloseLabel','Chữ nút Đóng')}
   <ColorField label="Màu nền nút Đóng" value={value.receiptCloseBackground||'#ffffff'} onChange={receiptCloseBackground=>patch({receiptCloseBackground})}/>
   <ColorField label="Màu viền nút Đóng" value={value.receiptCloseBorderColor||'#efd7e1'} onChange={receiptCloseBorderColor=>patch({receiptCloseBorderColor})}/>
  </SettingGroup>
  <StyleTypographyBlock title="Kiểu chữ nút Đóng" style={value.receiptCloseStyle||{}} onStyleChange={next=>patch({receiptCloseStyle:{...value.receiptCloseStyle,...next}})}/>
 </>;
}

export function OrderSuccessSectionSettings({productDetail,onChange}){
 const value=productDetail.purchaseOptions||{};
 const patch=next=>onChange({purchaseOptions:{...value,...next}});
 return <InspectorGroup title="Khung hộp thoại & kiểu chữ chung">
  <SettingGroup title="Khung hộp thoại đã đặt hàng">
   <NumberFields fields={RECEIPT_FRAME_FIELDS.slice(0,3)} value={value} onChange={patch}/>
   <UnitNumber label={"Cỡ chữ thông tin đơn (px)"} min={12} max={18} value={value.receiptFontSize??13} onChange={event=>patch({receiptFontSize:Number(event.target.value)})}/>
   <ColorField label="Màu nền hộp thoại" value={value.receiptModalBackground||'#fffafb'} onChange={receiptModalBackground=>patch({receiptModalBackground})}/>
   <ColorField label="Màu viền hộp thoại" value={value.receiptModalBorderColor||'#efd7e1'} onChange={receiptModalBorderColor=>patch({receiptModalBorderColor})}/>
   <ColorField label="Màu nhấn chính" value={value.receiptAccent||'#b8446d'} onChange={receiptAccent=>patch({receiptAccent})}/>
  </SettingGroup>
  <StyleTypographyBlock title="Kiểu chữ chung trong form đã đặt hàng" style={value.receiptTextStyle||{}} onStyleChange={next=>patch({receiptTextStyle:{...value.receiptTextStyle,...next}})}/>
 </InspectorGroup>;
}
