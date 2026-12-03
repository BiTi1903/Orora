import { useId } from "react";
import { InspectorGroup } from "./Inspector";
import CartSettings from "./CartSettings";
import MobileNavSettings from "./MobileNavSettings";
import SurfaceSettings from "./SurfaceSettings";
import LanguageSwitcherSettings from "./LanguageSwitcherSettings";
import { SettingGroup, SelectField, StyleTypographyBlock, ColorField } from "./ui";
import { BUILDER_COLOR_DEFAULTS } from "../controls/color-defaults";
import { SPACE_OPTIONS } from "./options";
import { FONT_OPTIONS } from "../../lib/typography";
import { brandTypography } from "../../lib/brand-typography";

export function NavbarSettings({ selected, navbar, onChange, onStyleChange }) {
  const fieldId = useId();
  const isLogo = selected === "navLogo";
  const linkIndex = String(selected || "").startsWith("navLink:") ? Number(selected.split(":")[1]) : 0;
  const link = (navbar.navLinks || [])[linkIndex] || { label: "", href: "/" };
  const style = isLogo ? navbar.navStyles?.logo : navbar.navStyles?.link;
  const space = (label, key) => (
    <SelectField
      label={label}
      value={style?.[key] ?? 0}
      options={SPACE_OPTIONS}
      suffix="px"
      onChange={(value) => onStyleChange({ [key]: Number(value) })}
    />
  );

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
      <details className="builder-advanced-controls">
        <summary>Đệm và lề hai bên</summary>
        <SettingGroup title="Padding / margin">
          <div className="builder-field-row">
            {/* {space("Margin trên", "marginTop")} */}
            {space("Margin phải", "marginRight")}
          </div>
          <div className="builder-field-row">
            {/* {space("Margin dưới", "marginBottom")} */}
            {space("Margin trái", "marginLeft")}
          </div>
          <div className="builder-field-row">
            {/* {space("Padding trên", "paddingTop")} */}
            {space("Padding phải", "paddingRight")}
          </div>
          <div className="builder-field-row">
            {/* {space("Padding dưới", "paddingBottom")} */}
            {space("Padding trái", "paddingLeft")}
          </div>
        </SettingGroup>
      </details>
    </>
  );
}

export function NavbarSectionSettings({ navbar, onChange, includeCart = true, includeLang = true }) {
  return (
    <>
      <InspectorGroup title="Bố cục cửa hàng">
        <label className="builder-field">Bố cục hiển thị
          <select value={navbar.navStyles?.surfaces?.layout || "classic"} onChange={e=>onChange({navStyles:{
            ...navbar.navStyles,surfaces:{...navbar.navStyles?.surfaces,layout:e.target.value}
          }})}>
            <option value="classic">Bố cục cũ (mặc định)</option>
            <option value="pink">Bố cục mới — chữ hồng, không khung</option>
          </select>
        </label>
      </InspectorGroup>
      <InspectorGroup title="Font chữ toàn site">
        {(() => {
          const surfaces = navbar.navStyles?.surfaces || {};
          const type = brandTypography(surfaces);
          const patch = (next) => onChange({ navStyles: { ...navbar.navStyles, surfaces: { ...surfaces, ...next } } });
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
            </>}
            <small className="builder-help">{type.mode === "brand"
              ? "Mọi tiêu đề, tên sản phẩm, logo dùng font tiêu đề; đoạn văn, giá, nút, giỏ hàng, form dùng font nội dung. Đoạn văn quá sát dòng tự giãn thoáng. Font chọn lẻ ở từng phần được giữ lại và dùng lại khi chuyển sang “Tùy chỉnh”."
              : "Mỗi chữ dùng font đã chọn trong mục Typography của chính nó."}</small>
          </>;
        })()}
      </InspectorGroup>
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
      <InspectorGroup title="Màu nút, hiệu ứng, cánh hoa và icon nút">
        <SurfaceSettings
          value={navbar.navStyles?.surfaces}
          onChange={(patch) =>
            onChange({
              navStyles: { ...navbar.navStyles, surfaces: { ...navbar.navStyles?.surfaces, ...patch } },
            })
          }
        />
      </InspectorGroup>
      <InspectorGroup title="Menu bên — mobile">
        {" "}
        <SettingGroup title="Menu bên — mobile">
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
            <label key={key}>
              {label}
              <input
                type="number"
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
                }
              />
            </label>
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
        </SettingGroup>
      </InspectorGroup>
    </>
  );
}
