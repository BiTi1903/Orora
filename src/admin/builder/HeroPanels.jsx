import {useId} from "react";
import {contrastRatio} from "../../lib/color-contrast";
import ImageUploadControl from "./ImageUploadControl";
import { UnitNumber, SettingGroup, StyleTypographyBlock, ColorField } from "./ui";

import {heroSecondaryColor, heroAccentStyle} from "../../lib/storefront-layout";

function HeroFieldSettings({ data, hero, onChange, classic, selected }) {
  const fieldId=useId();
  if (!data || data.type === "heroEmpty") {
    return (
      <div className="builder-empty">
        Chọn một thành phần trên preview.
      </div>
    );
  }

  if (data.type === "heroImage") {
    return (
      <SettingGroup title="Ảnh nền">
        {!classic && [["desktopCopyPosition", "máy tính", 62], ["mobileCopyPosition", "điện thoại", 60]].map(([key, device, fallback]) =>
          <label key={key} className="builder-field">Vị trí dọc của tiêu đề trên {device} ({hero.heroStyles?.[key] ?? fallback}%)
            <input type="range" min="20" max="80" value={hero.heroStyles?.[key] ?? fallback}
              onChange={event=>onChange({heroStyles:{...hero.heroStyles,[key]:Number(event.target.value)}})}/>
          </label>
        )}
        {!classic && <UnitNumber label="Lề mỗi bên ảnh Hero điện thoại (%, 0 để phủ kín)" min="0" max="10" value={hero.heroStyles?.mobileImageInset ?? 5} onChange={e=>onChange({heroStyles:{...hero.heroStyles,mobileImageInset:Math.min(10,Math.max(0,Number(e.target.value)))}})}/>}
        {!classic && <UnitNumber label={"Sắc hồng trên ảnh (%)"} min="0" max="100" value={hero.heroStyles?.tintPercent ?? 15} onChange={e=>onChange({heroStyles:{...hero.heroStyles,tintPercent:Math.min(100,Math.max(0,Number(e.target.value)))}})}/>}
        <ImageUploadControl label="Ảnh nền máy tính" value={hero.heroImage || ""} width={2000} onChange={heroImage => onChange({ heroImage })}/>
        <ImageUploadControl label="Ảnh nền điện thoại" value={hero.heroImageMobile || ""} width={1200} onChange={heroImageMobile => onChange({ heroImageMobile })}/>
        <small className="builder-help">Ảnh hero này cũng được dùng làm ảnh đại diện khi chia sẻ link trang chủ. Ứng dụng nhắn tin có thể cần cập nhật lại ảnh đã lưu đệm.</small>
        <div className="builder-field">
          <label>URL ảnh nền</label>
          <input
            value={hero.heroImage || ""}
            onChange={(e) =>
              onChange({ heroImage: e.target.value })
            }
            placeholder="/hero.jpg"
          />
          <small className="builder-help">
            Dán URL ảnh (Cloudinary hoặc đường dẫn local).
          </small>
        </div>

        {hero.heroImage && (
          <div
            style={{
              marginTop: 8,
              borderRadius: 12,
              overflow: "hidden",
              border: "1px solid #ead9e0",
              height: 120,
              backgroundImage: `url("${hero.heroImage}")`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
        )}
                <div className="builder-field" style={{ marginTop: 18 }}>
          <label>URL ảnh nền cho điện thoại</label>
          <input
            value={hero.heroImageMobile || ""}
            onChange={(e) =>
              onChange({ heroImageMobile: e.target.value })
            }
            placeholder="Để trống = dùng ảnh desktop"
          />
          <small className="builder-help">
            Chỉ dùng khi màn hình ≤ 600px. Nên dùng ảnh dọc (khoảng 4:5 hoặc 9:16).
            Muốn xem thử: chọn Mobile ở phía trên phần xem trước.
          </small>
        </div>

        {hero.heroImageMobile && (
          <div
            style={{
              marginTop: 8,
              borderRadius: 12,
              overflow: "hidden",
              border: "1px solid #ead9e0",
              height: 160,
              width: 100,
              backgroundImage: `url("${hero.heroImageMobile}")`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
        )}
      </SettingGroup>
    );
  }

  if (data.type === "heroRotator") {
    const text = (hero.heroRotator || []).join("\n");
    return (
      <SettingGroup title="Các từ đổi liên tục">
        <div className="builder-field"><label htmlFor="hero-rotator-prefix">Chữ trước từ chuyển động</label><input id="hero-rotator-prefix" maxLength={100} value={hero.heroRotatorPrefix ?? "Làn da"} placeholder="Làn da" onChange={(event) => onChange({ heroRotatorPrefix: event.target.value })} /></div>
        <div className="builder-field"><label htmlFor="hero-rotator-suffix">Chữ sau từ chuyển động</label><input id="hero-rotator-suffix" maxLength={100} value={hero.heroRotatorSuffix ?? "mỗi ngày"} placeholder="mỗi ngày" onChange={(event) => onChange({ heroRotatorSuffix: event.target.value })} /></div>
        <div className="builder-field">
          <label>Mỗi dòng một từ</label>
          <textarea
            rows={5}
            value={text}
            onChange={(e) =>
              onChange({
                heroRotator: e.target.value
                  .split("\n")
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            placeholder={"dịu nhẹ\nrạng rỡ\ntự tin"}
          />
          <small className="builder-help">
            Preview hiển thị từ đầu tiên. Trên trang thật sẽ xoay lần lượt.
          </small>
        </div>
      </SettingGroup>
    );
  }

  if (data.type === "heroButton") {
    const {label} = data.meta;
    const prefix = selected === "btnPrimary" ? "heroButton" : "shopButton";
    const textKey = classic ? prefix+"Text" : data.meta.textKey;
    const linkKey = classic ? prefix+"Link" : data.meta.linkKey;
    return (
      <SettingGroup title={label}>
        <div className="builder-field">
          <label>Chữ nút</label>
          <input
            value={hero[textKey] || ""}
            onChange={(e) =>
              onChange({ [textKey]: e.target.value })
            }
          />
        </div>
        <div className="builder-field">
          <label>Liên kết</label>
          <input
            value={hero[linkKey] || ""}
            onChange={(e) =>
              onChange({ [linkKey]: e.target.value })
            }
            placeholder="#about"
          />
        </div>
      </SettingGroup>
    );
  }

  if (data.type === "heroText") {
    const { key, label, rows } = data.meta;
    return (
      <SettingGroup title={label}>
        <div className="builder-field">
          <label htmlFor={`${fieldId}-content`}>Nội dung</label>
          {rows ? (
            <textarea
              id={`${fieldId}-content`}
              rows={rows}
              value={hero[key] || ""}
              onChange={(e) =>
                onChange({ [key]: e.target.value })
              }
            />
          ) : (
            <input
              id={`${fieldId}-content`}
              value={hero[key] || ""}
              onChange={(e) =>
                onChange({ [key]: e.target.value })
              }
            />
          )}
        </div>
      </SettingGroup>
    );
  }

  return null;
}

export function HeroSettings(props) {
  const {hero, onChange, data, selected} = props;
  const style = (key, patch) => onChange({heroStyles: {
    ...hero.heroStyles,
    [key]: {...(hero.heroStyles?.[key] ?? (key === "pinkActions" ? hero.heroStyles?.classicActions : undefined)), ...patch},
  }});
  const primary = hero.heroStyles?.btnPrimary || {};
  const secondary = hero.heroStyles?.btnSecondary || {};
  const textColor = props.classic ? secondary.color || '#ac466e' : heroSecondaryColor(hero.heroStyles);
  const ratio = contrastRatio(textColor, secondary.transparentFill ? 'transparent' : secondary.backgroundColor || 'transparent');
  const lowContrast = ratio != null && ratio < 4.5;

  return <>
    <HeroFieldSettings {...props} />
    {selected === 'btnPrimary' && <SettingGroup title="Nền và khung nút chính">
      <label className="admin-check"><input type="checkbox" checked={primary.transparentFill === true}
        onChange={e=>style('btnPrimary',{transparentFill:e.target.checked})}/>Nền trong suốt (bỏ chọn để dùng nút tô màu thương hiệu)</label>
      <ColorField label="Màu nền nút chính" value={primary.backgroundColor || '#a13269'} onChange={backgroundColor => style('btnPrimary', {backgroundColor, transparentFill:false})}/>
      <label className="admin-check"><input type="checkbox" checked={!!primary.borderColor && primary.borderColor !== 'transparent'}
        onChange={e=>style('btnPrimary',{borderColor:e.target.checked ? '#cf89a6' : 'transparent'})}/>Hiện viền nút chính</label>
      <ColorField label="Viền nút chính" value={primary.borderColor || '#bf8ca1'} onChange={borderColor => style('btnPrimary', {borderColor})}/>
      <UnitNumber label={"Bo góc nút chính (px)"} min="0" max="80" placeholder="5" value={primary.borderRadius ?? ""} onChange={event => style('btnPrimary', {borderRadius: Number(event.target.value)})}/>
    </SettingGroup>}
    {selected === 'btnSecondary' && <SettingGroup title="Nền và độ tương phản nút phụ">
      <label className="admin-check"><input type="checkbox" checked={secondary.transparentFill === true}
        onChange={e=>style('btnSecondary',{transparentFill:e.target.checked,backgroundColor:secondary.backgroundColor || '#ffffff'})}/>Nền trong suốt</label>
      {!props.classic && <ColorField label="Màu chữ nút phụ" value={textColor} onChange={color => style("btnSecondary", {color})}/>}
      <ColorField label="Nền nút phụ" value={secondary.backgroundColor || '#ffffff'} onChange={backgroundColor => style('btnSecondary', {backgroundColor, transparentFill:false})}/>
      <label className="admin-check"><input type="checkbox" checked={!!secondary.borderColor && secondary.borderColor !== 'transparent'}
        onChange={e=>style('btnSecondary',{borderColor:e.target.checked ? '#cf89a6' : 'transparent'})}/>Hiện viền nút phụ</label>
      <ColorField label="Viền nút phụ" value={secondary.borderColor || '#dbb7c5'} onChange={borderColor => style('btnSecondary', {borderColor})}/>
      <UnitNumber label={"Bo góc nút phụ (px)"} min="0" max="80" placeholder="5" value={secondary.borderRadius ?? ""} onChange={event => style('btnSecondary', {borderRadius: Number(event.target.value)})}/>
      <p className="builder-help" role={lowContrast ? 'alert' : undefined}>
        {ratio == null ? 'Chưa tính được độ tương phản cho màu này.' : `Độ tương phản ước tính: ${ratio.toFixed(2)}:1.${lowContrast ? ' Dưới 4,5:1 — nên tăng tương phản chữ và nền.' : ''}`}
        {' '}Kiểm tra thêm trên ảnh thật; nền kính có thể làm thay đổi kết quả.
      </p>
    </SettingGroup>}
    {!props.classic && data?.type === "heroButton" && <UnitNumber label={"Khoảng dưới cụm nút trên điện thoại (px)"} min="0" max="80" value={(hero.heroStyles?.pinkActions ?? hero.heroStyles?.classicActions)?.mobileBottomGap ?? 12} onChange={e=>style('pinkActions',{mobileBottomGap:Math.min(80,Math.max(0,Number(e.target.value)))})}/>}
    {!props.classic && data?.type === "heroButton" && <UnitNumber label={"Khoảng dưới cụm nút trên máy tính (px)"} min="0" max="80" value={(hero.heroStyles?.pinkActions ?? hero.heroStyles?.classicActions)?.desktopBottomGap ?? 16} onChange={e=>style('pinkActions',{desktopBottomGap:Math.min(80,Math.max(0,Number(e.target.value)))})}/>}
    {!props.classic && data?.type === "heroButton" && <UnitNumber label={"Hạ cụm nút (px)"} min="0" max="48" value={(hero.heroStyles?.pinkActions ?? hero.heroStyles?.classicActions)?.offset ?? 12} onChange={e=>style('pinkActions',{offset:Math.min(48,Math.max(0,Number(e.target.value)))})}/>}
    {!props.classic && data?.type === "heroButton" ? <StyleTypographyBlock title="Kiểu chữ chung cho hai nút" style={(hero.heroStyles?.pinkActions ?? hero.heroStyles?.classicActions) || {}} onStyleChange={patch=>style('pinkActions',patch)}/> : ["heroText", "heroButton"].includes(data?.type) && <StyleTypographyBlock title="Kiểu chữ phần đang chọn" style={hero.heroStyles?.[selected] || {}} onStyleChange={patch => style(selected, patch)}/>}
    {data?.type === "heroRotator" && <>
      <StyleTypographyBlock title="Chữ trước / sau" style={hero.heroStyles?.rotator || {}} onStyleChange={patch => style('rotator', patch)}/>
      <StyleTypographyBlock title="Từ thay đổi — kiểu chữ và độ đậm" style={heroAccentStyle(hero.heroStyles?.rotatorAccent)} onStyleChange={patch => style('rotatorAccent', patch)}/>
    </>}
    {["chip1", "chip2", "chip3"].includes(selected) && (
      <SettingGroup title="Hiển thị nhãn Hero">
        {!props.classic && <label className="admin-check">
          <input type="checkbox" checked={hero.heroStyles?.mobileChips?.framed === true}
            onChange={e => style("mobileChips", { framed: e.target.checked })}/>
          Dùng khung kính cho các nhãn trên máy tính và điện thoại
        </label>}
        <label className="admin-check">
          <input
            type="checkbox"
            checked={hero.heroStyles?.mobileChips?.enabled !== false}
            onChange={(e) => style("mobileChips", { enabled: e.target.checked })}
          />
          Hiện dải thẻ kính trên điện thoại (chỉnh chi tiết khung & nền ở tab Thiết lập mục)
        </label>
      </SettingGroup>
    )}
  </>;
}
