import PetalSettings from "./PetalSettings";
import ButtonIconSettings from "./ButtonIconSettings";
import {useRef,useState} from "react";
import ChatChannelChooser from "../../components/ChatChannelChooser";
import "../../styles/chat-button.css";
import {animateButtonPress} from '../../lib/button-press';
import {ColorField,SettingGroup} from './ui';
import {BUTTON_THEME_DEFAULTS,buttonThemeVariables} from '../../lib/glass-surfaces';

const CHAT_FIELDS=[['chatPanelWidth','Chiều rộng khung chat AI (px)',340,280,440],['chatPanelHeight','Chiều cao khung chat AI (px)',520,280,680]];
const GLASS_FIELDS=[['opacity','Độ đục (%)',78,45,100],['blur','Độ mờ nền (px)',18,0,30],['frameBlur','Độ mờ khung nội dung (px)',6,0,10],['rimOpacity','Độ đậm viền kính (0–1)',.8,0,1,.05]];
const TOGGLES=[['header','Navbar trên'],['chat','Nút chat'],['tabs','Thanh thông tin sản phẩm'],['close','Nút đóng popup'],['chatStretch','Kéo giãn nút chat như giọt nước'],['buttons','Các nút trên mobile'],['frames','Các khung nội dung trên mobile'],['rims','Viền kính trên mobile']];
export default function SurfaceSettings({value={},onChange}){
 const [previewChat,setPreviewChat]=useState(false);
 const chatAnchor=useRef(null);
 const fields=items=>items.map(([key,label,fallback,min,max,step=1])=><label className="builder-field" key={key}>{label}<input type="number" min={min} max={max} step={step} value={value[key]??fallback} onChange={e=>onChange({[key]:Number(e.target.value)})}/></label>);
 return <>
  <SettingGroup title="Màu nút chính (toàn site)">
   <ColorField label="Màu nền nút" value={value.buttonColor||BUTTON_THEME_DEFAULTS.buttonColor} onChange={buttonColor=>onChange({buttonColor})}/>
   <ColorField label="Màu chữ trên nút" value={value.buttonTextColor||BUTTON_THEME_DEFAULTS.buttonTextColor} onChange={buttonTextColor=>onChange({buttonTextColor})}/>
   <label className="builder-field">Kiểu kính lỏng
    <select value={value.buttonGlass||BUTTON_THEME_DEFAULTS.buttonGlass} onChange={e=>onChange({buttonGlass:e.target.value})}>
     <option value="clear">Kính trong (nhìn xuyên rõ)</option>
     <option value="medium">Kính đặc vừa</option>
     <option value="solid">Kính đặc</option>
     <option value="off">Không kính (màu đặc)</option>
    </select>
   </label>
   {(value.buttonGlass||BUTTON_THEME_DEFAULTS.buttonGlass)!=='off'&&fields([['buttonGlassBlur','Độ mờ phía sau kính (px)',BUTTON_THEME_DEFAULTS.buttonGlassBlur,0,24]])}
   <div className="builder-button-theme-preview" data-button-glass={(value.buttonGlass||BUTTON_THEME_DEFAULTS.buttonGlass)!=='off'?'':undefined} style={buttonThemeVariables(value).variables}>
    <span className="website-order-submit">Đặt hàng ngay</span>
    <span className="cart-primary">Thêm vào giỏ</span>
   </div>
   <small className="builder-help">Áp dụng cho nút chính: Đặt hàng, Mua ngay, Thanh toán, giỏ hàng, nút ở đầu trang… Màu chữ nên đậm khi nền nhạt để dễ đọc. Xem trước bên phải sau khi đổi.</small>
  </SettingGroup>
  <SettingGroup title="Kiểu nút và hiệu ứng sản phẩm">
   {fields([
    ['buttonRadius','Bo góc nút (px)',26,0,48],
    ['effectDuration','Thời gian hiệu ứng nút (ms)',280,0,800,20],
    ['buttonShadow','Độ đậm bóng nút (%)',10,0,40],
    ['buttonLift','Độ nổi nút khi rê chuột (px)',3,0,8],
    ['photoShadow','Độ đậm bóng ảnh (%)',8,0,40],
    ['cardLift','Độ nổi thẻ sản phẩm (px)',3,0,10],
    ['photoZoom','Phóng ảnh khi rê chuột (%)',2.5,0,12,.5],
    ['scrollPan','Chuyển động ảnh theo cuộn — bố cục mới (%, 0 để tắt)',2,0,4,.5],
    ['entryDistance','Độ trượt khi sản phẩm xuất hiện (px)',18,0,48],
   ])}
   <ColorField label="Màu chữ báo lỗi biểu mẫu" value={value.formErrorColor || "#81294d"} onChange={formErrorColor=>onChange({formErrorColor})}/>
   <button type="button" className="admin-btn storefront-effect-preview" style={{'--shop-button-lift':`-${value.buttonLift??3}px`,'--shop-effect-duration':`${value.effectDuration??280}ms`,borderRadius:value.buttonRadius??26,boxShadow:`0 3px 10px rgb(64 32 44 / ${value.buttonShadow??10}%)`}}>Xem sản phẩm</button>
  </SettingGroup>
  <SettingGroup title="Hiệu ứng nhấn nút — website và admin">
   <label className="admin-check"><input type="checkbox" role="switch" checked={value.pressFeedback!==false} onChange={e=>onChange({pressFeedback:e.target.checked})}/>Hiệu ứng nhấn cho toàn bộ nút</label>
   <label className="admin-check"><input type="checkbox" role="switch" checked={value.cursorSparkle===true} onChange={e=>onChange({cursorSparkle:e.target.checked})}/>Hiệu ứng lấp lánh theo chuột (máy tính)</label>
   <label className="admin-check"><input type="checkbox" role="switch" checked={value.hideNavOnScroll!==false} onChange={e=>onChange({hideNavOnScroll:e.target.checked})}/>Ẩn thanh điều hướng khi cuộn xuống</label>
   {fields([['pressDuration','Thời gian phản hồi nút (ms)',240,120,500,20],['pressDepth','Độ nhún khi nhấn (%)',4,2,10]])}
   <button type="button" className="admin-btn" data-press-preview onClick={event=>animateButtonPress(event.currentTarget,false,value)}>Nhấn thử hiệu ứng</button>
   <small className="builder-help">Áp dụng desktop, mobile và admin; nút chat nảy rõ hơn. Hiệu ứng tự tắt khi thiết bị yêu cầu giảm chuyển động. Lưu tất cả để áp dụng.</small>
  </SettingGroup>
  <SettingGroup title="Hiệu ứng mở form chat">
   <label className="admin-check"><input type="checkbox" role="switch" checked={value.chatPopupAnimation!==false} onChange={e=>onChange({chatPopupAnimation:e.target.checked})}/>Mở form chat từ nút chat</label>
   {fields([['chatPopupDuration','Thời gian mở form chat (ms)',420,200,700,20]])}
   <button type="button" className="admin-btn" ref={chatAnchor} onClick={()=>setPreviewChat(v=>!v)}>{previewChat?'Đóng xem trước chat':'Xem thử mở form chat'}</button>
   {previewChat&&<div data-admin-preview><ChatChannelChooser anchor={chatAnchor} motion={value} preview animatePreview onAI={()=>{}} onClose={()=>setPreviewChat(false)}/></div>}
   <small className="builder-help">Khung lớn dần từ vị trí nút mở, không bật hai lần; áp dụng cả khung chọn Zalo/AI và hội thoại AI.</small>
  </SettingGroup>
  <PetalSettings value={value.petals} onChange={patch=>onChange({petals:{...value.petals,...patch}})}/>
  <ButtonIconSettings value={value.buttonIcons} onChange={buttonIcons=>onChange({buttonIcons})}/>
  <SettingGroup title="Kích thước và vị trí khung chat AI">
   {fields(CHAT_FIELDS)}
   <small className="builder-help">Áp dụng cả desktop và mobile; khung tự thu vừa màn hình. Nội dung và kiểu chữ chỉnh tại Chat AI.</small>
  </SettingGroup>
  <SettingGroup title="Hiệu ứng kính — chỉ mobile">
   <details><summary>Thành phần áp dụng và chất liệu</summary>
    {TOGGLES.map(([key,label])=><label className="admin-check" key={key}><input type="checkbox" role="switch" checked={value[key]!==false} onChange={e=>onChange({[key]:e.target.checked})}/>{label}</label>)}
    {fields(GLASS_FIELDS)}
    <small className="builder-help">Chọn Mobile trên Preview để kiểm tra. Nền hội thoại AI luôn giữ đặc để dễ đọc.</small>
   </details>
  </SettingGroup>
 </>;
}
