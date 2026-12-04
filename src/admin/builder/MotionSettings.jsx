import {useRef,useState} from "react";
import {PAGE_TRANSITION_STYLES,pageTransitionStyle} from "../../lib/glass-surfaces";
import {cursorLabelSettings} from "../../lib/pointer-effects";
import {toCss} from "../../lib/typography";
import {UnitNumber,ColorField,SettingGroup,StyleTypographyBlock} from "./ui";
import "../../styles/page-motion.css";

// Admin › Thiết kế toàn trang: chuyển trang + thanh tải, khung chờ khi tải sản phẩm, con trỏ "Xem" + nút hút theo chuột.
// Lưu vào navStyles.surfaces; trang thật đọc qua applyGlassSurfaces, TopProgress và PointerEffects.
const PAGES=[{title:"Trang chủ",tone:"#f6dfe8"},{title:"Chi tiết sản phẩm",tone:"#efe4f4"}];

function TransitionPreview({value}){
 const [page,setPage]=useState(0),[run,setRun]=useState(0),[loading,setLoading]=useState(false);
 const timer=useRef(0);
 const style=pageTransitionStyle(value),duration=Math.max(150,Math.min(700,Number(value.pageTransitionDuration)||320));
 const play=()=>{
  clearTimeout(timer.current);
  setLoading(value.topProgress!==false);
  setPage(current=>1-current);setRun(count=>count+1);
  timer.current=setTimeout(()=>setLoading(false),duration+500);
 };
 const current=PAGES[page];
 return <div className="builder-motion-preview" data-admin-preview aria-label="Xem trước chuyển trang">
  <div className="builder-motion-stage" style={{'--page-transition-duration':`${duration}ms`,'--top-progress-color':value.topProgressColor||undefined,'--top-progress-height':`${Math.max(2,Math.min(6,Number(value.topProgressHeight)||3))}px`}}>
   {loading&&<span className="builder-motion-progress" aria-hidden="true"/>}
   <div key={run} className={`builder-motion-page${run&&value.pageTransition!==false?` is-${style}`:''}`} style={{background:current.tone}}>
    <strong>{current.title}</strong><span/><span/><span className="is-short"/>
   </div>
  </div>
  <button type="button" className="admin-btn" onClick={play}>Xem thử chuyển trang</button>
 </div>;
}

function SkeletonPreview({value}){
 const vars={'--skeleton-speed':`${Math.max(.8,Math.min(3,Number(value.skeletonSpeed)||1.5))}s`,'--skeleton-radius':`${Math.max(0,Math.min(28,Number(value.skeletonRadius??14)))}px`,...(value.skeletonBase?{'--skeleton-base':value.skeletonBase}:{}),...(value.skeletonShine?{'--skeleton-shine':value.skeletonShine}:{})};
 return <div className={`builder-skeleton-preview product-skeleton${value.skeletonShimmer===false?' is-static':''}`} style={vars} data-admin-preview aria-label="Xem trước khung chờ">
  {[0,1].map(index=><div key={index} className="product-skeleton-card" aria-hidden="true"><div className="loading-placeholder product-skeleton-image"/><div className="loading-placeholder loading-line product-skeleton-title"/><div className="loading-placeholder loading-line product-skeleton-price"/><div className="loading-placeholder product-skeleton-button"/></div>)}
 </div>;
}

function PointerPreview({value}){
 const options=cursorLabelSettings(value);
 const [label,setLabel]=useState(null),[pull,setPull]=useState({x:0,y:0});
 return <div className="builder-pointer-preview" data-admin-preview aria-label="Xem trước con trỏ và nút hút theo chuột">
  <div className="builder-pointer-image" style={options.label?{cursor:'none'}:undefined} onMouseMove={event=>{if(!options.label)return;const rect=event.currentTarget.getBoundingClientRect();setLabel({x:event.clientX-rect.left,y:event.clientY-rect.top});}} onMouseLeave={()=>setLabel(null)}>
   <span className="builder-pointer-hint">{options.label?'Rê chuột vào ảnh':'Con trỏ “Xem” đang tắt'}</span>
   {options.label&&<div className={`cursor-label is-preview${label?' is-visible':''}`} style={{...options.style,transform:`translate3d(${label?.x??-200}px,${label?.y??-200}px,0)`}} aria-hidden="true"><span style={toCss(value.cursorLabelStyle,{responsive:false})}>{options.text}</span></div>}
  </div>
  <button type="button" className="admin-btn primary builder-pointer-button" style={{translate:`${pull.x}px ${pull.y}px`}} onMouseMove={event=>{if(!options.magnetic)return;const rect=event.currentTarget.getBoundingClientRect(),dx=(event.clientX-(rect.left+rect.width/2-pull.x))/(rect.width/2),dy=(event.clientY-(rect.top+rect.height/2-pull.y))/(rect.height/2);setPull({x:Math.max(-1,Math.min(1,dx))*options.strength,y:Math.max(-1,Math.min(1,dy))*options.strength*.6});}} onMouseLeave={()=>setPull({x:0,y:0})}>Nút hút theo chuột</button>
 </div>;
}

export default function MotionSettings({value={},onChange}){
 const number=(key,label,fallback,min,max,step=1)=><UnitNumber key={key} label={label} min={min} max={max} step={step} value={value[key]??fallback} onChange={event=>onChange({[key]:Number(event.target.value)})}/>;
 const toggle=(key,label,on=true)=><label className="admin-check" key={key}><input type="checkbox" role="switch" checked={on?value[key]!==false:value[key]===true} onChange={event=>onChange({[key]:event.target.checked})}/>{label}</label>;
 return <>
  <SettingGroup title="Chuyển trang và thanh tải">
   {toggle('pageTransition','Chuyển trang mượt giữa các trang')}
   {value.pageTransition!==false&&<>
    <label className="builder-field">Kiểu chuyển trang<select value={pageTransitionStyle(value)} onChange={event=>onChange({pageTransitionStyle:event.target.value})}>{PAGE_TRANSITION_STYLES.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
    {number('pageTransitionDuration','Thời gian chuyển trang (ms)',320,150,700,10)}
   </>}
   {toggle('topProgress','Thanh tải mảnh trên đầu trang')}
   {value.topProgress!==false&&<>
    <ColorField label="Màu thanh tải" value={value.topProgressColor||'#b8446d'} onChange={topProgressColor=>onChange({topProgressColor})}/>
    {number('topProgressHeight','Độ dày thanh tải (px)',3,2,6)}
   </>}
   <TransitionPreview value={value}/>
   <small className="builder-help">Chuyển trang chạy trên trình duyệt hỗ trợ (Chrome, Edge, Safari mới); máy khác chuyển bình thường. Navbar và thanh dưới đứng yên. Thanh tải chỉ hiện khi trang/sản phẩm tải lâu hơn 0,12 giây. Tự tắt hiệu ứng khi máy bật giảm chuyển động.</small>
  </SettingGroup>
  <SettingGroup title="Khung chờ khi tải sản phẩm">
   {toggle('skeletonShimmer','Ánh sáng chạy qua khung chờ')}
   <ColorField label="Màu nền khung chờ" value={value.skeletonBase||'#f5e8ee'} onChange={skeletonBase=>onChange({skeletonBase})}/>
   {value.skeletonShimmer!==false&&<ColorField label="Màu ánh sáng" value={value.skeletonShine||'#fff7fa'} onChange={skeletonShine=>onChange({skeletonShine})}/>}
   {value.skeletonShimmer!==false&&number('skeletonSpeed','Tốc độ một lượt sáng (giây)',1.5,.8,3,.1)}
   {number('skeletonRadius','Bo góc ảnh khung chờ (px)',14,0,28)}
   <SkeletonPreview value={value}/>
   <small className="builder-help">Hiện ở danh sách sản phẩm, gợi ý theo nhu cầu và trang chi tiết khi đang tải.</small>
  </SettingGroup>
  <SettingGroup title="Con trỏ “Xem” và nút hút theo chuột — máy tính">
   {toggle('cursorLabel','Con trỏ thành nhãn khi rê vào ảnh sản phẩm')}
   {value.cursorLabel!==false&&<>
    <label className="builder-field">Chữ trên con trỏ<input value={value.cursorLabelText??'Xem'} maxLength={16} onChange={event=>onChange({cursorLabelText:event.target.value})}/></label>
    {number('cursorLabelSize','Kích thước nhãn (px)',72,44,120)}
    <ColorField label="Màu nền nhãn" value={value.cursorLabelBackground||'#b8446d'} onChange={cursorLabelBackground=>onChange({cursorLabelBackground})}/>
    <details><summary>Kiểu chữ trên con trỏ</summary><StyleTypographyBlock title="Chữ trên con trỏ" style={value.cursorLabelStyle||{}} onStyleChange={next=>onChange({cursorLabelStyle:{...value.cursorLabelStyle,...next}})}/></details>
   </>}
   {toggle('magnetic','Nút chính hơi hút theo chuột')}
   {value.magnetic!==false&&number('magneticStrength','Độ hút tối đa (px)',6,2,16)}
   <PointerPreview value={value}/>
   <small className="builder-help">Chỉ trên máy tính có chuột (điện thoại không đổi). Nút hút: nút ở đầu trang chủ, Thêm vào giỏ / Mua ngay, Mua ngay trong giỏ và nút Đặt hàng. Tự tắt khi máy bật giảm chuyển động.</small>
  </SettingGroup>
 </>;
}
