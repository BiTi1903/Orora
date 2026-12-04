import ButtonIconSettings from "./ButtonIconSettings";
import MotionSettings from "./MotionSettings";
import {useRef,useState} from "react";
import ChatChannelChooser from "../../components/ChatChannelChooser";
import "../../styles/chat-button.css";
import {animateButtonPress} from '../../lib/button-press';
import { UnitNumber,ColorField,SettingGroup} from './ui';

const CHAT_FIELDS=[['chatPanelWidth','Chiều rộng khung chat AI (px)',340,280,440],['chatPanelHeight','Chiều cao khung chat AI (px)',520,280,680]];
const GLASS_FIELDS=[['opacity','Độ đục (%)',78,45,100],['blur','Độ mờ nền (px)',18,0,30],['frameBlur','Độ mờ nền hộp thoại (px)',6,0,10],['rimOpacity','Độ đậm viền kính (0–1)',.8,0,1,.05]];
const TOGGLES=[['header','Navbar trên'],['chat','Nút chat'],['tabs','Thanh thông tin sản phẩm'],['close','Nút đóng popup'],['chatStretch','Kéo giãn nút chat như giọt nước'],['buttons','Các nút trên mobile'],['frames','Các khung nội dung trên mobile'],['rims','Viền kính trên mobile']];
export default function SurfaceSettings({value={},onChange}){
 const [previewChat,setPreviewChat]=useState(false);
 const chatAnchor=useRef(null);
 const fields=items=>items.map(([key,label,fallback,min,max,step=1])=><UnitNumber key={key} label={label} min={min} max={max} step={step} value={value[key]??fallback} onChange={e=>onChange({[key]:Number(e.target.value)})}/>);
 return <>
  <SettingGroup title="Hiệu ứng cao cấp">
   <label className="admin-check"><input type="checkbox" role="switch" checked={value.sheen!==false} onChange={e=>onChange({sheen:e.target.checked})}/>Vệt sáng trên ảnh sản phẩm</label>
   {fields([['tiltStrength','Độ nghiêng ảnh khi rê chuột (độ)',4,0,10,.5],['sheenStrength','Độ sáng vệt sáng (%)',35,0,70]])}
   <label className="admin-check"><input type="checkbox" role="switch" checked={value.ctaShimmer!==false} onChange={e=>onChange({ctaShimmer:e.target.checked})}/>Ánh nhũ chạy qua nút Đặt hàng</label>
   <label className="admin-check"><input type="checkbox" role="switch" checked={value.secondaryShimmer!==false} onChange={e=>onChange({secondaryShimmer:e.target.checked})}/>Ánh sáng lướt qua nút Xem sản phẩm và nút Đăng ký nhận tin</label>
   {(value.ctaShimmer!==false||value.secondaryShimmer!==false)&&fields([['shimmerInterval','Ánh sáng lặp lại sau (giây)',6,3,15],['shimmerStrength','Độ sáng ánh sáng lướt (%)',45,10,80]])}
   <div className="builder-premium-preview" data-premium-preview style={{'--card-tilt-max':`${value.tiltStrength??4}deg`,'--card-sheen':String((value.sheenStrength??35)/100),'--cta-shimmer-cycle':`${value.shimmerInterval??6}s`,'--cta-shimmer-strength':String((value.shimmerStrength??45)/100)}}>
    <div className={`builder-premium-card${value.sheen!==false?' has-sheen':''}`} onMouseMove={e=>{const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;e.currentTarget.style.setProperty('--tx',((x-.5)*2).toFixed(3));e.currentTarget.style.setProperty('--ty',((.5-y)*2).toFixed(3));e.currentTarget.style.setProperty('--mx',`${x*100}%`);e.currentTarget.style.setProperty('--my',`${y*100}%`);}} onMouseLeave={e=>{e.currentTarget.style.setProperty('--tx','0');e.currentTarget.style.setProperty('--ty','0');}}>Rê chuột thử</div>
    <span className={`builder-premium-cta${value.ctaShimmer!==false?' has-shimmer':''}`}>Đặt hàng ngay</span>
    <span className={`builder-premium-cta is-secondary${value.secondaryShimmer!==false?' has-shimmer':''}`}>Xem sản phẩm</span>
   </div>
   <small className="builder-help">Điện thoại: vệt sáng quét một lần khi thẻ hiện ra (không nghiêng theo tay để tránh hỏi quyền cảm biến). Hiệu ứng chuyển trang khi mở sản phẩm chỉnh ở mục “Chuyển trang và thanh tải” ngay bên dưới. Mọi hiệu ứng tự tắt khi máy bật giảm chuyển động.</small>
  </SettingGroup>
  <MotionSettings value={value} onChange={onChange}/>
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
