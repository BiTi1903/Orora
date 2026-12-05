import { useId } from "react";
import { InspectorGroup } from "./Inspector";
import CartSettings from "./CartSettings";
import MobileNavSettings from "./MobileNavSettings";
import SurfaceSettings from "./SurfaceSettings";
import LanguageSwitcherSettings from "./LanguageSwitcherSettings";
import { UnitNumber, StyleTypographyBlock, ColorField, SettingGroup } from "./ui";
import { BUILDER_COLOR_DEFAULTS } from "../controls/color-defaults";
import { FONT_OPTIONS, NON_VI_NATIVE_FONTS, toBareFontFamily } from "../../lib/typography";
import { brandTypography } from "../../lib/brand-typography";
import { SiteColorFields } from "./SiteStyleSettings";
import { HOME_SPACE_DEFAULTS } from "../../lib/glass-surfaces";

export function NavbarSettings({ selected, navbar, onChange, onStyleChange }) {
  const fieldId = useId();
  const isLogo = selected === "navLogo";
  const linkIndex = String(selected || "").startsWith("navLink:") ? Number(selected.split(":")[1]) : 0;
  const link = (navbar.navLinks || [])[linkIndex] || { label: "", href: "/" };
  const style = isLogo ? navbar.navStyles?.logo : navbar.navStyles?.link;

  if (selected === "navCart") return <CartSettings navbar={navbar} onChange={onChange} />;
  if (selected === "navLang") return <LanguageSwitcherSettings navbar={navbar} onChange={onChange} />;

  return (
    <>
      <SettingGroup title={isLogo ? "Logo" : `Link ${linkIndex + 1}`}>
        {isLogo ? (
          <div className="builder-field">
            <label htmlFor={`${fieldId}-logo`}>Chữ logo</label>
            <input
              id={`${fieldId}-logo`}
              value={navbar.navLogo || ""}
              onChange={(e) => onChange({ navLogo: e.target.value })}
            />
          </div>
        ) : (
          <>
            <div className="builder-field">
              <label htmlFor={`${fieldId}-link`}>Chữ link</label>
              <input
                id={`${fieldId}-link`}
                value={link.label || ""}
                onChange={(e) => onChange({ _linkIndex: linkIndex, _link: { label: e.target.value } })}
              />
            </div>
            <div className="builder-field">
              <label htmlFor={`${fieldId}-href`}>Đường dẫn</label>
              <input
                id={`${fieldId}-href`}
                value={link.href || ""}
                onChange={(e) => onChange({ _linkIndex: linkIndex, _link: { href: e.target.value } })}
              />
            </div>
            <small className="builder-help">
              Mặc định: Về Chúng Tôi → /#about, Sản phẩm → /#shop, Liên Hệ → /#contact (footer). Để trống hoặc
              "/" sẽ dùng link mặc định.
            </small>
            <small className="builder-help">Font, căn lề, margin và padding dùng chung cho mọi link.</small>
          </>
        )}
      </SettingGroup>
      <StyleTypographyBlock style={style} onStyleChange={onStyleChange} />
    </>
  );
}

export function ThemeSettingsPanel({ navbar, onChange }) {
  const surfaces = navbar.navStyles?.surfaces || {};
  const type = brandTypography(surfaces);
  const patch = (next) => onChange({ navStyles: { ...navbar.navStyles, surfaces: { ...surfaces, ...next } } });
  const fonts = FONT_OPTIONS.filter((option) => option.value);
  const bodyBare = toBareFontFamily(type.body);
  const displayBare = toBareFontFamily(type.display);
  return (
    <>
      <InspectorGroup title="Font chữ toàn site" defaultOpen>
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
          {(NON_VI_NATIVE_FONTS.has(bodyBare) || NON_VI_NATIVE_FONTS.has(displayBare)) && (
            <small className="builder-help">
              Gợi ý font tiếng Việt chuẩn dấu: Be Vietnam Pro, Plus Jakarta Sans, Mulish, Montserrat (nội dung) · Cormorant Garamond, Playfair Display, Lora (tiêu đề).
            </small>
          )}
        </>}
        <small className="builder-help">{type.mode === "brand"
          ? "Mọi tiêu đề, tên sản phẩm, logo dùng font tiêu đề; đoạn văn, giá, nút, giỏ hàng, form dùng font nội dung. Đoạn văn quá sát dòng tự giãn thoáng. Font chọn lẻ ở từng phần được giữ lại và dùng lại khi chuyển sang “Tùy chỉnh”."
          : "Mỗi chữ dùng font đã chọn trong mục Typography của chính nó."}</small>
      </InspectorGroup>
      <InspectorGroup title="Màu chung toàn site">
        <SiteColorFields surfaces={surfaces} patch={patch} />
      </InspectorGroup>
      <InspectorGroup title="Bố cục cửa hàng">
        <label className="builder-field">Bố cục hiển thị
          <select value={surfaces.layout || "classic"} onChange={(e) => patch({ layout: e.target.value })}>
            <option value="classic">Bố cục cũ (mặc định)</option>
            <option value="pink">Bố cục mới — chữ hồng, không khung</option>
          </select>
        </label>
      </InspectorGroup>
      <InspectorGroup title="Khoảng cách các mục trang chủ">
        <UnitNumber label="Khoảng đệm trên/dưới mỗi mục — máy tính (px)" min={16} max={160} value={surfaces.homeSpace ?? HOME_SPACE_DEFAULTS.desktop} onChange={(e) => patch({ homeSpace: Number(e.target.value) })} />
        <UnitNumber label="Khoảng đệm trên/dưới mỗi mục — điện thoại (px)" min={12} max={120} value={surfaces.homeSpaceMobile ?? HOME_SPACE_DEFAULTS.mobile} onChange={(e) => patch({ homeSpaceMobile: Number(e.target.value) })} />
        <small className="builder-help">Khoảng cách giữa hai mục bằng 2 lần số này. Mục nào đã chỉnh đệm riêng thì giữ số riêng đó.</small>
        <label className="admin-check"><input type="checkbox" role="switch" checked={surfaces.homeDivider !== false} onChange={(e) => patch({ homeDivider: e.target.checked })} />Đường kẻ mảnh phân cách giữa các mục</label>
        {surfaces.homeDivider !== false && <ColorField label="Màu đường kẻ phân cách" value={surfaces.homeDividerColor || HOME_SPACE_DEFAULTS.dividerColor} onChange={(homeDividerColor) => patch({ homeDividerColor })} />}
      </InspectorGroup>
      <InspectorGroup title="Hiệu ứng và icon nút">
        <SurfaceSettings value={surfaces} onChange={patch} />
      </InspectorGroup>
    </>
  );
}

export function NavbarSectionSettings({ navbar, onChange, includeCart = true, includeLang = true }) {
  return (
    <>
      <ThemeSettingsPanel navbar={navbar} onChange={onChange} />
      {includeLang && (
        <InspectorGroup title="Đa ngôn ngữ (VI / EN / JP)">
          <LanguageSwitcherSettings navbar={navbar} onChange={onChange} />
        </InspectorGroup>
      )}
      {includeCart && (
        <InspectorGroup title="Form giỏ hàng & nút giỏ hàng">
          <CartSettings navbar={navbar} onChange={onChange} />
        </InspectorGroup>
      )}
      <InspectorGroup title="Thanh điều hướng dưới — mobile">
        <MobileNavSettings navbar={navbar} onChange={onChange} />
      </InspectorGroup>
      <InspectorGroup title="Menu bên — mobile">
        <ColorField
          label="Màu nền kính"
          value={navbar.navStyles?.drawer?.background}
          fallback={BUILDER_COLOR_DEFAULTS.navDrawerBackground}
          onChange={(background) =>
            onChange({
              navStyles: { ...navbar.navStyles, drawer: { ...navbar.navStyles?.drawer, background } },
            })
          }
        />
        {[
          ["widthPercent", "Chiều rộng menu (% màn hình)", 50, 40, 80],
          ["opacity", "Độ đục (%)", 82, 40, 100],
          ["blur", "Độ mờ nền (px)", 24, 0, 32],
          ["radius", "Bo góc (px)", 24, 0, 32],
        ].map(([key, label, fallback, min, max]) => (
          <UnitNumber key={key} label={label}
            min={min}
            max={max}
            value={navbar.navStyles?.drawer?.[key] ?? fallback}
            onChange={(e) =>
              onChange({
                navStyles: {
                  ...navbar.navStyles,
                  drawer: { ...navbar.navStyles?.drawer, [key]: Number(e.target.value) },
                },
              })
            } />
        ))}
        <StyleTypographyBlock
          title="Chữ menu bên"
          style={navbar.navStyles?.drawer?.text || {}}
          onStyleChange={(patch) =>
            onChange({
              navStyles: {
                ...navbar.navStyles,
                drawer: {
                  ...navbar.navStyles?.drawer,
                  text: { ...navbar.navStyles?.drawer?.text, ...patch },
                },
              },
            })
          }
        />
      </InspectorGroup>
    </>
  );
}
