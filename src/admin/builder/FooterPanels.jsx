import { ColorField, SettingGroup, StyleTypographyBlock, UnitNumber } from "./ui";

export function FooterSettings({ selected, data, footer, onChange, onStyleChange }) {
  if (!data || data.type === "ftEmpty") {
    return (
      <div className="builder-empty">
        Chọn một thành phần trên preview.
      </div>
    );
  }

  const { key, label, rows, styleKey } = data.meta;
  const style = footer.footerStyles?.[styleKey] || {};

  return (
    <>
      <SettingGroup title={label}>
        <div className="builder-field">
          <label>Nội dung</label>
          {rows ? (
            <textarea
              rows={rows}
              value={footer[key] || ""}
              onChange={(e) => onChange({ [key]: e.target.value })}
            />
          ) : (
            <input
              value={footer[key] || ""}
              onChange={(e) => onChange({ [key]: e.target.value })}
            />
          )}
        </div>
      </SettingGroup>
      {ICON_KEYS.has(selected) && <FooterIconSettings value={footer.footerIcons || {}} onChange={(patch) => onChange({ footerIcons: { ...footer.footerIcons, ...patch } })} />}
      <StyleTypographyBlock style={style} onStyleChange={onStyleChange} />
    </>
  );
}

const ICON_KEYS = new Set(["ftZalo", "ftPhone", "ftEmail", "ftAddress", "ftInstagram", "ftFacebook", "ftTikTok", "ftYouTube", "ftContactTitle", "ftSocialTitle"]);

/** Biểu tượng logo mạng xã hội và liên hệ ở chân trang. */
function FooterIconSettings({ value, onChange }) {
  return (
    <SettingGroup title="Biểu tượng cạnh chữ">
      <label className="admin-check"><input type="checkbox" role="switch" checked={value.social !== false} onChange={(e) => onChange({ social: e.target.checked })} />Logo mạng xã hội (Instagram, Facebook, TikTok, YouTube)</label>
      <label className="admin-check"><input type="checkbox" role="switch" checked={value.contact !== false} onChange={(e) => onChange({ contact: e.target.checked })} />Biểu tượng liên hệ (Zalo, điện thoại, email, địa chỉ)</label>
      <ColorField label="Màu biểu tượng" value={value.color || "#181316"} fallback="#181316" onChange={(color) => onChange({ color })} />
      <UnitNumber label="Cỡ biểu tượng (px)" min={12} max={28} value={value.size ?? 16} onChange={(e) => onChange({ size: Number(e.target.value) })} />
    </SettingGroup>
  );
}
