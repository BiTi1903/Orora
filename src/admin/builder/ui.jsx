import { NON_VI_NATIVE_FONTS, TRANSFORM_OPTIONS } from "../../lib/typography";
import { useContext, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { BUILT_IN_TYPE_PRESETS, pickTypeStyle, getTypeClipboard, setTypeClipboard, subscribeTypeClipboard, useTypePresets } from "./typography-tools";
import { CompactInspectorContext } from "./inspector-context";
import { useBrandTypographyMode } from "./brand-typography-context";
import { toSafeHexColor } from "./ui.helpers";
import { ColorField as SharedColorField } from "../controls/fields";
import {
  FONT_OPTIONS,
  WEIGHT_OPTIONS,
  toFullFontFamily,
  toBareFontFamily,
} from "./options";

export function StyleTypographyBlock({ style = {}, onStyleChange, title = "Kiểu chữ" }) {
  return (
    <SettingGroup title={title} collapsible={false}>
      <TypographyControls
        style={{
          fontFamily: toBareFontFamily(style.fontFamily),
          fontSize: style.fontSize ?? "",
          mobileFontSize: style.mobileFontSize ?? 0,
          fontWeight: style.fontWeight ?? "",
          color: style.color || "",
          letterSpacing: style.letterSpacing ?? "",
          lineHeight: style.lineHeight ?? "",
          italic: style.italic || style.fontStyle === "italic",
          textAlign: style.textAlign || "left",
          textTransform: style.textTransform || "",
          marginTop: style.marginTop ?? "",
          marginRight: style.marginRight ?? "",
          marginBottom: style.marginBottom ?? "",
          marginLeft: style.marginLeft ?? "",
          paddingTop: style.paddingTop ?? "",
          paddingRight: style.paddingRight ?? "",
          paddingBottom: style.paddingBottom ?? "",
          paddingLeft: style.paddingLeft ?? "",
          maxWidth: style.maxWidth ?? 100,
        }}
        onChange={(patch) => {
          const next = { ...patch };
          if ("fontFamily" in patch) {
            next.fontFamily = toFullFontFamily(patch.fontFamily);
          }
          if ("italic" in patch) {
            next.fontStyle = patch.italic ? "italic" : "normal";
          }
          onStyleChange(next);
        }}
      />
    </SettingGroup>
  );
}

const WEIGHT_NAMES = { 300: "Mảnh", 400: "Thường", 500: "Vừa", 600: "Đậm vừa", 700: "Đậm", 800: "Rất đậm" };
const ALIGN_OPTIONS = [
  ["left", "Căn trái", "M4 6h16M4 10h10M4 14h16M4 18h10"],
  ["center", "Căn giữa", "M4 6h16M7 10h10M4 14h16M7 18h10"],
  ["right", "Căn phải", "M4 6h16M10 10h10M4 14h16M10 18h10"],
  ["justify", "Căn đều", "M4 6h16M4 10h16M4 14h16M4 18h16"],
];

/** Ô số có đơn vị (px, %) — gõ trực tiếp, để trống là dùng mặc định. */
export function NumberStepField({ label, value, onChange, min, max, step = 1, suffix = "px", placeholder = "Mặc định", hint }) {
  const id = useId();
  const shown = value === "" || value === null || value === undefined || Number.isNaN(Number(value)) ? "" : value;
  return (
    <div className="builder-field builder-number">
      <label htmlFor={id}>{label}</label>
      <div className="builder-number-box">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={shown}
          placeholder={placeholder}
          onChange={(event) => {
            const raw = event.target.value;
            if (raw === "") return onChange("");
            let next = Number(raw);
            if (!Number.isFinite(next)) return;
            if (min !== undefined) next = Math.max(min, next);
            if (max !== undefined) next = Math.min(max, next);
            onChange(next);
          }}
        />
        {suffix && <span aria-hidden="true">{suffix}</span>}
      </div>
      {hint && <small className="builder-number-hint">{hint}</small>}
    </div>
  );
}

/** Ô số dùng chung cho mọi bảng chỉnh: nhãn gọn phía trên, đơn vị (px, ms, %) nằm trong ô.
    Giữ nguyên props của <input type="number"> nên thay thẳng cho ô cũ; tên đầy đủ vẫn đọc được qua aria-label. */
export function UnitNumber({ label, className = "", hint, ...input }) {
  const id = useId();
  const text = typeof label === "string" ? label : "";
  const match = text.match(/^(.*?)\s*\((px|ms|%|s|em|vh|vw|giây|phút)\)\s*$/);
  const shortLabel = match ? match[1] : label;
  const unit = match ? match[2] : "";
  return (
    <div className={`builder-field builder-number ${className}`.trim()}>
      <label htmlFor={id}>{shortLabel}</label>
      <div className="builder-number-box">
        <input id={id} type="number" inputMode="decimal" aria-label={text || undefined} {...input} />
        {unit && <span aria-hidden="true">{unit}</span>}
      </div>
      {hint && <small className="builder-number-hint">{hint}</small>}
    </div>
  );
}

/** Thanh công cụ kiểu chữ: bộ kiểu có sẵn / tự lưu, sao chép và dán kiểu giữa các phần. */
function TypographyTools({ style, onChange, typographyMode }) {
  const presetApi = useTypePresets();
  const clipboard = useSyncExternalStore(subscribeTypeClipboard, getTypeClipboard, getTypeClipboard);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [notice, setNotice] = useState("");
  const selectId = useId();
  const custom = presetApi?.presets || [];
  const flash = (text) => { setNotice(text); setTimeout(() => setNotice(""), 1800); };
  const apply = (preset) => {
    const next = { ...preset.style };
    if (typographyMode === "brand") delete next.fontFamily;
    else if (preset.role && !next.fontFamily && presetApi?.fonts) next.fontFamily = toBareFontFamily(presetApi.fonts[preset.role]);
    onChange(next);
    flash(`Đã áp “${preset.name}”`);
  };
  const current = pickTypeStyle(style);
  return (
    <div className="builder-type-tools">
      <div className="builder-field">
        <label htmlFor={selectId}>Kiểu có sẵn</label>
        <select id={selectId} value="" onChange={(event) => {
          const id = event.target.value;
          const preset = [...custom, ...BUILT_IN_TYPE_PRESETS].find((item) => item.id === id);
          if (preset) apply(preset);
        }}>
          <option value="">Chọn để áp nhanh…</option>
          {custom.length > 0 && <optgroup label="Bộ kiểu của tôi">{custom.map((preset) => <option key={preset.id} value={preset.id}>{preset.name}</option>)}</optgroup>}
          <optgroup label="Có sẵn">{BUILT_IN_TYPE_PRESETS.map((preset) => <option key={preset.id} value={preset.id}>{preset.name} · {preset.style.fontSize}/{preset.style.mobileFontSize}px</option>)}</optgroup>
        </select>
      </div>
      <div className="builder-type-actions">
        <button type="button" onClick={() => { setTypeClipboard(current); flash("Đã sao chép kiểu chữ"); }}>Sao chép kiểu</button>
        <button type="button" disabled={!clipboard} onClick={() => { const next = { ...clipboard }; if (typographyMode === "brand") delete next.fontFamily; onChange(next); flash("Đã dán kiểu chữ"); }}>Dán kiểu</button>
        {presetApi && <button type="button" aria-expanded={naming} onClick={() => setNaming((open) => !open)}>Lưu thành bộ kiểu</button>}
      </div>
      {naming && presetApi && (
        <form className="builder-type-save" onSubmit={(event) => {
          event.preventDefault();
          const trimmed = name.trim().slice(0, 40);
          if (!trimmed) return;
          presetApi.save({ id: `custom-${Date.now().toString(36)}`, name: trimmed, style: current });
          setName(""); setNaming(false); flash(`Đã lưu “${trimmed}” — bấm Lưu tất cả để giữ lại`);
        }}>
          <input aria-label="Tên bộ kiểu" placeholder="Ví dụ: Tiêu đề sản phẩm" value={name} maxLength={40} onChange={(event) => setName(event.target.value)} />
          <button type="submit" disabled={!name.trim()}>Lưu</button>
        </form>
      )}
      {custom.length > 0 && presetApi && (
        <details className="builder-type-mine">
          <summary>Bộ kiểu của tôi ({custom.length})</summary>
          <ul>
            {custom.map((preset) => (
              <li key={preset.id}>
                <span style={{ fontWeight: preset.style.fontWeight, fontStyle: preset.style.italic ? "italic" : undefined, textTransform: preset.style.textTransform || undefined }}>{preset.name}</span>
                <small>{preset.style.fontSize ? `${preset.style.fontSize}px` : "Mặc định"}</small>
                <button type="button" aria-label={`Xóa bộ kiểu ${preset.name}`} onClick={() => presetApi.remove(preset.id)}>Xóa</button>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="builder-type-notice" role="status" aria-live="polite">{notice}</p>
    </div>
  );
}

export function TypographyControls({ style, onChange }) {
  const s = style || {};
  const typographyMode = useBrandTypographyMode();
  const weightId = useId();
  return (
    <div className="builder-type-panel">
      <TypographyTools style={s} onChange={onChange} typographyMode={typographyMode} />
      {typographyMode === "brand" ? (
        <p className="builder-help">Font: đang dùng <strong>Font chữ toàn site</strong> (Thiết kế chung › Font chữ toàn site). Chọn “Tùy chỉnh từng phần” ở đó nếu muốn đặt font riêng cho chữ này.</p>
      ) : (
        <>
          <SelectField label="Font" value={s.fontFamily} options={FONT_OPTIONS} onChange={(value) => onChange({ fontFamily: value })} />
          {NON_VI_NATIVE_FONTS.has(s.fontFamily) && (
            <p className="builder-help">Font {s.fontFamily} có thể thiếu một số dấu tiếng Việt; gợi ý chuẩn dấu: Be Vietnam Pro, Plus Jakarta Sans, Mulish, Montserrat.</p>
          )}
        </>
      )}
      <div className="builder-field-row">
        <NumberStepField label="Cỡ chữ máy tính" value={s.fontSize} min={8} max={200} onChange={(value) => onChange({ fontSize: value })} />
        <NumberStepField label="Cỡ chữ điện thoại" value={Number(s.mobileFontSize) > 0 ? s.mobileFontSize : ""} min={8} max={120} placeholder="Tự động" onChange={(value) => onChange({ mobileFontSize: value === "" ? 0 : value })} />
      </div>
      <div className="builder-field">
        <label htmlFor={weightId}>Độ đậm</label>
        <select id={weightId} value={s.fontWeight ?? ""} onChange={(event) => onChange({ fontWeight: event.target.value === "" ? "" : Number(event.target.value) })}>
          <option value="">Mặc định</option>
          {WEIGHT_OPTIONS.map((weight) => <option key={weight} value={weight}>{weight} · {WEIGHT_NAMES[weight] || ""}</option>)}
        </select>
      </div>
      <ColorField label="Màu chữ" value={s.color} onChange={(color) => onChange({ color })} />
      <div className="builder-field">
        <span className="builder-field-label" id={`${weightId}-align`}>Căn chữ</span>
        <div className="builder-segmented" role="group" aria-labelledby={`${weightId}-align`}>
          {ALIGN_OPTIONS.map(([value, label, path]) => (
            <button key={value} type="button" className={s.textAlign === value ? "active" : ""} onClick={() => onChange({ textAlign: value })} title={label} aria-label={label} aria-pressed={s.textAlign === value}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d={path} /></svg>
            </button>
          ))}
        </div>
      </div>
      <div className="builder-field-row builder-type-style-row">
        <label className="builder-field">
          Chữ hoa / thường
          <select value={s.textTransform || ""} onChange={(e) => onChange({ textTransform: e.target.value })}>
            {TRANSFORM_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <div className="builder-field">
          <span className="builder-field-label">Kiểu chữ</span>
          <button type="button" aria-pressed={Boolean(s.italic)} className={`builder-toggle ${s.italic ? "active" : ""}`} onClick={() => onChange({ italic: !s.italic })}>
            <i>I</i> In nghiêng
          </button>
        </div>
      </div>
      <details className="builder-advanced-controls">
        <summary>Giãn chữ, giãn dòng và khoảng cách</summary>
        <div className="builder-field-row">
          <NumberStepField label="Giãn chữ" value={s.letterSpacing} min={-5} max={20} step={0.1} onChange={(value) => onChange({ letterSpacing: value })} />
          <NumberStepField label="Giãn dòng" value={s.lineHeight} min={0.8} max={3} step={0.05} suffix="" onChange={(value) => onChange({ lineHeight: value })} />
        </div>
        <SpacingControls style={s} onChange={onChange} />
        <div className="builder-field builder-range">
          <label>
            Chiều rộng tối đa
            <span className="builder-range-row">
              <input type="range" min={30} max={100} step={5} value={Number(s.maxWidth) || 100} onChange={(event) => onChange({ maxWidth: Number(event.target.value) })} />
              <output>{Number(s.maxWidth) || 100}%</output>
            </span>
          </label>
        </div>
      </details>
    </div>
  );
}

export function SettingGroup({ title, children, collapsible = true }) {
  const scope = useContext(CompactInspectorContext),
    ref = useRef(null);
  const compact = Boolean(scope && !scope.nested && collapsible);
  const advanced = /khung|padding|margin|khoảng cách|bố cục|tỷ lệ|hiệu ứng/i.test(title);
  const nestedScope = useMemo(() => (scope ? { ...scope, nested: true } : null), [scope]);
  const content = (
    <CompactInspectorContext.Provider value={nestedScope}>{children}</CompactInspectorContext.Provider>
  );
  useLayoutEffect(() => {
    if (!compact || !ref.current) return;
    ref.current.open =
      !advanced && scope.root.current?.querySelector("[data-compact-setting]") === ref.current;
  }, [scope, title, compact, advanced]);
  if (compact)
    return (
      <details
        name={scope.groupName}
        ref={ref}
        className="builder-setting-group compact-setting-group"
        data-compact-setting
      >
        <summary>
          <h3>{title}</h3>
          {advanced && <span className="builder-group-badge">Nâng cao</span>}
        </summary>
        <div className="builder-setting-content">{content}</div>
      </details>
    );
  return (
    <div className="builder-setting-group">
      <h3>{title}</h3>
      <div className="builder-setting-content">{content}</div>
    </div>
  );
}

export function SelectField({ label, value, options, suffix = "", onChange }) {
  const id = useId();
  const list = Array.isArray(options) ? options : [];
  const raw = value ?? "";
  const hasValue = list.some((option) => String(option) === String(raw));
  const selectValue = raw === "" || hasValue ? raw : String(raw);
  const extra =
    raw !== "" && !hasValue ? (
      <option value={selectValue}>
        {selectValue}
        {suffix}
      </option>
    ) : null;

  return (
    <div className="builder-field">
      <label htmlFor={id}>{label}</label>

      <select id={id} value={selectValue} onChange={(e) => onChange(e.target.value)}>
        {raw === "" && !hasValue && <option value="">—</option>}
        {extra}
        {list.map((option) => (
          <option key={String(option)} value={option}>
            {option === "" ? "Mặc định" : `${option}${suffix || ""}`}
          </option>
        ))}
      </select>
    </div>
  );
}

const SIDES = [
  ["Top", "trên"],
  ["Right", "phải"],
  ["Bottom", "dưới"],
  ["Left", "trái"],
];

/** Khoảng cách dạng hộp: ô ngoài là margin, ô trong là padding — gõ số px cho từng cạnh. */
export function SpacingControls({ style = {}, onChange, kinds = ["margin", "padding"] }) {
  const sideInputs = (kind) =>
    SIDES.map(([side, label]) => {
      const key = kind + side;
      const value = style[key];
      return (
        <input
          key={side}
          className={`builder-box-input is-${side.toLowerCase()}`}
          type="number"
          inputMode="numeric"
          min={kind === "margin" ? -200 : 0}
          max={400}
          aria-label={`${kind === "margin" ? "Margin" : "Padding"} ${label}`}
          title={`${kind === "margin" ? "Khoảng cách ngoài" : "Đệm trong"} — cạnh ${label} (px)`}
          placeholder="–"
          value={value === "" || value === null || value === undefined ? "" : value}
          onChange={(event) => onChange({ [key]: event.target.value === "" ? "" : Number(event.target.value) })}
        />
      );
    });
  const tools = (kind) => {
    const top = style[kind + "Top"];
    return (
      <span className="builder-box-tools">
        <button type="button" disabled={top === "" || top === undefined || top === null} onClick={() => onChange(Object.fromEntries(SIDES.map(([side]) => [kind + side, Number(top)])))} title="Dùng số cạnh trên cho cả 4 cạnh" aria-label={`${kind === "margin" ? "Khoảng cách ngoài" : "Đệm trong"}: đều 4 cạnh`}>Đều</button>
        <button type="button" onClick={() => onChange(Object.fromEntries(SIDES.map(([side]) => [kind + side, ""])))} aria-label={`${kind === "margin" ? "Khoảng cách ngoài" : "Đệm trong"}: đặt lại`} title="Xóa số, dùng mặc định">Xóa</button>
      </span>
    );
  };
  const box = (kind, inner) => (
    <div className={`builder-box builder-box--${kind}`} role="group" aria-label={kind === "margin" ? "Margin · Khoảng cách ngoài" : "Padding · Khoảng đệm trong"}>
      <span className="builder-box-title">{kind === "margin" ? "Khoảng cách ngoài" : "Đệm trong"}{tools(kind)}</span>
      {sideInputs(kind)}
      <div className="builder-box-inner">{inner}</div>
    </div>
  );
  const hasMargin = kinds.includes("margin"), hasPadding = kinds.includes("padding");
  const content = <span className="builder-box-content">Nội dung</span>;
  const padding = hasPadding ? box("padding", content) : content;
  return (
    <div className="builder-spacing-box">
      <div className="builder-spacing-head">Khoảng cách (px)</div>
      {hasMargin ? box("margin", padding) : padding}
      <p className="builder-help">Ô ngoài: cách các phần xung quanh. Ô trong: đệm bên trong khung. Để trống là dùng mặc định.</p>
    </div>
  );
}

/** Visual Builder dùng chung ColorField của admin (bảng màu + mã màu + nút mặc định). */
export function ColorField({ label, value, onChange, fallback }) {
  return <SharedColorField label={label} value={value} onChange={onChange} fallback={fallback || toSafeHexColor(value)} placeholder={value ? undefined : "Mặc định (theo giao diện)"} />;
}

/** Chỉnh nền và khoảng đệm trên/dưới đồng nhất cho từng mục trên trang. */
export function SectionSurfaceControls({ value = {}, onChange, label = "Màu nền mục" }) {
  return (
    <>
      <ColorField label={label} value={value.background || ""} onChange={(background) => onChange({ background })} />
      <div className="builder-field-row">
        <NumberStepField label="Đệm trên" value={value.paddingTop ?? ""} min={0} max={240} onChange={(paddingTop) => onChange({ paddingTop })} />
        <NumberStepField label="Đệm dưới" value={value.paddingBottom ?? ""} min={0} max={240} onChange={(paddingBottom) => onChange({ paddingBottom })} />
      </div>
    </>
  );
}
