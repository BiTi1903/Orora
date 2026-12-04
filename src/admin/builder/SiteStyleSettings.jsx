import { ColorField } from "./ui";
import { FONT_OPTIONS, NON_VI_NATIVE_FONTS, toBareFontFamily } from "../../lib/typography";
import { brandTypography } from "../../lib/brand-typography";
import { BRAND_COLOR_DEFAULTS } from "../../lib/brand-colors";

// Một chỗ chỉnh màu và font chung cho toàn website (lưu ở navStyles.surfaces).
export function SiteFontFields({ surfaces = {}, patch }) {
  const type = brandTypography(surfaces);
  const fonts = FONT_OPTIONS.filter((option) => option.value);
  return <>
    <label className="builder-field">Cách áp font
      <select value={type.mode} onChange={(e) => patch({ fontMode: e.target.value })}>
        <option value="brand">Dùng 2 font chung cho cả trang (khuyên dùng)</option>
        <option value="custom">Tùy chỉnh font riêng từng phần</option>
      </select>
    </label>
    {type.mode === "brand" && <>
      <label className="builder-field">Font tiêu đề
        <select value={type.display} onChange={(e) => patch({ fontDisplay: e.target.value })}>
          {fonts.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
      <label className="builder-field">Font nội dung, nút và form
        <select value={type.body} onChange={(e) => patch({ fontBody: e.target.value })}>
          {fonts.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
      {(NON_VI_NATIVE_FONTS.has(toBareFontFamily(type.body)) || NON_VI_NATIVE_FONTS.has(toBareFontFamily(type.display))) && <small className="builder-help">
        Gợi ý font tiếng Việt chuẩn dấu: Be Vietnam Pro, Plus Jakarta Sans, Mulish, Montserrat (nội dung) · Cormorant Garamond, Playfair Display, Lora (tiêu đề).
      </small>}
    </>}
    <small className="builder-help">{type.mode === "brand"
      ? "Mọi tiêu đề, tên sản phẩm, logo dùng font tiêu đề; đoạn văn, giá, nút, giỏ hàng, form dùng font nội dung. Font chọn lẻ ở từng phần được giữ lại và dùng lại khi chuyển sang “Tùy chỉnh”."
      : "Mỗi chữ dùng font đã chọn trong mục Typography của chính nó."}</small>
  </>;
}

export function SiteColorFields({ surfaces = {}, patch }) {
  const changed = ["brandAccent", "brandInk", "brandBackground"].some((key) => surfaces[key]);
  return <>
    <ColorField label="Màu nhấn (nút, liên kết, điểm nhấn)" value={surfaces.brandAccent || ""} fallback={BRAND_COLOR_DEFAULTS.accent} onChange={(value) => patch({ brandAccent: value })} />
    <ColorField label="Màu chữ chính" value={surfaces.brandInk || ""} fallback={BRAND_COLOR_DEFAULTS.ink} onChange={(value) => patch({ brandInk: value })} />
    <ColorField label="Màu nền trang" value={surfaces.brandBackground || ""} fallback={BRAND_COLOR_DEFAULTS.background} onChange={(value) => patch({ brandBackground: value })} />
    <small className="builder-help">Áp cho mọi chỗ chưa chọn màu riêng. Phần nào đã đặt màu riêng trong mục của nó thì giữ màu đó.</small>
    {changed && <button type="button" className="admin-btn" onClick={() => patch({ brandAccent: "", brandInk: "", brandBackground: "" })}>Dùng lại màu mặc định</button>}
  </>;
}

export default function SiteStyleMenu({ surfaces, onPatch, disabled }) {
  return <details className="builder-site-style">
    <summary className="admin-btn" aria-disabled={disabled || undefined}>
      <span className="builder-site-style-swatch" aria-hidden="true" style={{ background: surfaces?.brandAccent || BRAND_COLOR_DEFAULTS.accent }} />
      Màu & font chung
    </summary>
    <div className="builder-site-style-panel" role="group" aria-label="Màu và font chung toàn website">
      <strong>Màu chung</strong>
      <SiteColorFields surfaces={surfaces || {}} patch={onPatch} />
      <hr />
      <strong>Font chữ toàn site</strong>
      <SiteFontFields surfaces={surfaces || {}} patch={onPatch} />
      <small className="builder-help">Xem trước ngay bên dưới; bấm “Lưu tất cả” để áp lên website.</small>
    </div>
  </details>;
}
