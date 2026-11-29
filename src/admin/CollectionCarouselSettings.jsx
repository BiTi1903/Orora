import { useId } from "react";

export default function CollectionCarouselSettings({ value = {}, onChange }) {
  const id = useId();
  const interval = Number(value.intervalSeconds);
  const seconds = Number.isFinite(interval) && interval >= 1 && interval <= 30 ? interval : 3;
  return <fieldset className="slogan-design-editor collection-carousel-settings">
    <legend>Dải sản phẩm</legend>
    <label className="admin-check"><input type="checkbox" checked={value.stationaryCart !== false} onChange={e=>onChange({stationaryCart:e.target.checked})}/>Giữ nút giỏ hàng đứng yên trong bố cục mới</label>
    <label className="builder-field">Số sản phẩm mỗi màn hình điện thoại
      <select value={value.phoneCount ?? 1} onChange={event => onChange({phoneCount: Number(event.target.value)})}>
        <option value={1}>1 sản phẩm lớn</option><option value={2}>2 sản phẩm</option>
      </select>
    </label>
    <label className="admin-check"><input type="checkbox" checked={value.stationaryView !== false} onChange={e=>onChange({stationaryView:e.target.checked})}/>Giữ nút xem sản phẩm đứng yên khi trượt</label>
    <label className="builder-field">Thời gian trượt (ms)<input type="number" min="150" max="1400" step="50" value={value.slideMs ?? 800} onChange={e=>onChange({slideMs:Number(e.target.value)})}/></label>
    <label className="admin-check" htmlFor={`${id}-enabled`}><input id={`${id}-enabled`} type="checkbox" role="switch" checked={value.autoPlay !== false} onChange={event => onChange({ autoPlay: event.target.checked })} />Tự động chuyển sản phẩm khi cuộn tới</label>
    <div className="admin-field builder-field"><label htmlFor={`${id}-interval`}>Thời gian giữa hai lần chuyển (giây)</label><input id={`${id}-interval`} type="number" min={1} max={30} step={1} value={seconds} disabled={value.autoPlay === false} onChange={event => { const number = Number(event.target.value); onChange({ intervalSeconds: Number.isFinite(number) ? Math.min(30, Math.max(1, Math.round(number))) : 3 }); }} /></div>
    <small className="admin-muted">Mặc định 3 giây. Chỉ bắt đầu đếm khi khu vực sản phẩm xuất hiện trên màn hình; ra khỏi khu vực thì tạm dừng. Preview đứng yên để dễ chỉnh.</small>
  </fieldset>;
}
