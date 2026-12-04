import { SettingGroup, StyleTypographyBlock } from "./ui";

const DEFAULT_FOOTER_SURFACE = {
  background: "#231019",
  textColor: "#f6eef1",
  accentColor: "#e8a2b8",
  watermarkOpacity: 4,
};

function FooterSurfaceGroup({ footer, onChange }) {
  const surface = { ...DEFAULT_FOOTER_SURFACE, ...(footer.footerStyles?.surface || {}) };
  const updateSurface = (patch) =>
    onChange({
      footerStyles: {
        ...(footer.footerStyles || {}),
        surface: { ...(footer.footerStyles?.surface || {}), ...patch },
      },
    });
  return (
    <SettingGroup title="Nền & Màu sắc Chân trang">
      <div className="builder-field">
        <label>Màu nền Chân trang</label>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="color" value={/^#[0-9a-f]{6}$/i.test(surface.background) ? surface.background : "#231019"} onChange={(e) => updateSurface({ background: e.target.value })} />
          <input value={surface.background} onChange={(e) => updateSurface({ background: e.target.value })} placeholder="#231019" />
        </div>
      </div>
      <div className="builder-field">
        <label>Màu chữ chính</label>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="color" value={/^#[0-9a-f]{6}$/i.test(surface.textColor) ? surface.textColor : "#f6eef1"} onChange={(e) => updateSurface({ textColor: e.target.value })} />
          <input value={surface.textColor} onChange={(e) => updateSurface({ textColor: e.target.value })} placeholder="#f6eef1" />
        </div>
      </div>
      <div className="builder-field">
        <label>Màu nhấn & tiêu đề cột</label>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="color" value={/^#[0-9a-f]{6}$/i.test(surface.accentColor) ? surface.accentColor : "#e8a2b8"} onChange={(e) => updateSurface({ accentColor: e.target.value })} />
          <input value={surface.accentColor} onChange={(e) => updateSurface({ accentColor: e.target.value })} placeholder="#e8a2b8" />
        </div>
      </div>
      <div className="builder-field">
        <label>Độ mờ chữ chìm ORORA ({surface.watermarkOpacity}%)</label>
        <input type="range" min={0} max={15} step={1} value={Number(surface.watermarkOpacity) || 0} onChange={(e) => updateSurface({ watermarkOpacity: Number(e.target.value) })} />
      </div>
      <button type="button" className="builder-mini-btn" onClick={() => updateSurface({ ...DEFAULT_FOOTER_SURFACE })}>
        Dùng mặc định Mận Espresso (#231019)
      </button>
    </SettingGroup>
  );
}

export function FooterSettings({ data, footer, onChange, onStyleChange }) {
  if (!data || data.type === "ftEmpty") {
    return (
      <>
        <FooterSurfaceGroup footer={footer} onChange={onChange} />
        <div className="builder-empty">
          Chọn một thành phần chữ trên preview để sửa nội dung & kiểu chữ.
        </div>
      </>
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
      <StyleTypographyBlock style={style} onStyleChange={onStyleChange} />
      <FooterSurfaceGroup footer={footer} onChange={onChange} />
    </>
  );
}
