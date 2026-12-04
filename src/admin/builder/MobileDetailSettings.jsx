import { UnitNumber,SettingGroup} from './ui';
import {MOBILE_DETAIL_FIELDS} from '../../lib/product-detail-mobile';
const groups=[['general','Cỡ chữ và khoảng cách gọn hơn'],['assurance','Khung cam kết'],['care','Hướng dẫn chăm sóc'],['faq','Câu hỏi thường gặp']];
const fieldGroup=key=>key.startsWith('assurance')?'assurance':key.startsWith('care')?'care':key.startsWith('faq')?'faq':'general';
export default function MobileDetailSettings({value={},onChange}) {
 return <SettingGroup title="Chi tiết sản phẩm — chỉ mobile">
  <small className="builder-help">Chọn Mobile trên Preview để xem. Các cỡ chữ này ưu tiên trên điện thoại; desktop giữ kiểu chữ hiện có. Nội dung sản phẩm không bị rút bớt.</small>
  {groups.map(([group,title])=><details key={group}><summary>{title}</summary>
   {MOBILE_DETAIL_FIELDS.filter(([key])=>fieldGroup(key)===group).map(([key,label,fallback,min,max])=><UnitNumber key={key} label={`${label} (px)`} min={min} max={max} value={value[key]??fallback} onChange={e=>onChange({[key]:Number(e.target.value)})}/>)}
  </details>)}
 </SettingGroup>;
}

/** Khoảng trống giữa khối cuối của trang chi tiết sản phẩm và chân trang. */
export function PageBottomSettings({value={},onChange}) {
 return <SettingGroup title="Khoảng trống trước chân trang">
  <small className="builder-help">Khoảng cách từ khối cuối cùng (Khám phá thêm, nội dung chi tiết…) tới chân trang. Chân trang tự chừa chỗ cho thanh Mua ngay dính dưới màn hình điện thoại nên không cần để trống thêm.</small>
  <UnitNumber label="Máy tính (px)" min={0} max={160} value={value.desktop??24} onChange={e=>onChange({desktop:Number(e.target.value)})}/>
  <UnitNumber label="Điện thoại (px)" min={0} max={120} value={value.mobile??16} onChange={e=>onChange({mobile:Number(e.target.value)})}/>
 </SettingGroup>;
}
