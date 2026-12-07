import { UnitNumber, SettingGroup, SelectField, StyleTypographyBlock, ColorField } from "./ui";

export default function HeroGlassSettings({ hero, onChange }) {
  const hs = hero.heroStyles || {};
  const mc = hs.mobileChips || {};
  const cards = Array.isArray(hero.heroGlassCards)
    ? hero.heroGlassCards.filter((card) => card && typeof card === "object")
    : [];
  const edit = (index, patch) =>
    onChange({ heroGlassCards: cards.map((card, n) => (n === index ? { ...card, ...patch } : card)) });
  const patchMc = (patch) =>
    onChange({
      heroStyles: {
        ...hs,
        mobileChips: { ...mc, ...patch },
      },
    });

  return (
    <>
      <SettingGroup title="Tiêu đề H1 cho SEO">
        <div className="builder-field">
          <label htmlFor="hero-seo-heading">Tiêu đề H1 ẩn (Google và trình đọc màn hình)</label>
          <input
            id="hero-seo-heading"
            maxLength={120}
            value={hero.heroSeoHeading || ""}
            placeholder="ORORA – Chăm sóc cơ thể chuẩn Y khoa Nhật Bản"
            onChange={(event) => onChange({ heroSeoHeading: event.target.value })}
          />
        </div>
        <small className="builder-help">
          Chỉ dùng khi ô Tiêu đề lớn để trống (ví dụ logo nằm trong ảnh nền). Không hiển thị trên trang nhưng
          giúp trang chủ có thẻ H1 rõ nghĩa. Để trống sẽ dùng câu mặc định ở ô gợi ý.
        </small>
      </SettingGroup>
      <SettingGroup title="Thẻ kính">
        <div className="builder-field">
          <label htmlFor="hero-glass-eyebrow">Nhãn kính phía trên tiêu đề</label>
          <input
            id="hero-glass-eyebrow"
            maxLength={100}
            value={hero.heroEyebrow || ""}
            placeholder="Để trống để ẩn nhãn kính"
            onChange={(event) => onChange({ heroEyebrow: event.target.value })}
          />
        </div>
        <small className="builder-help">
          Thẻ không có nội dung sẽ ẩn. Hiện nổi trên máy tính và xếp thành dải thẻ kính gọn sang trên điện
          thoại. Bấm Lưu tất cả để áp dụng.
        </small>
        {[1, 2, 3].map((number) => (
          <div className="builder-field" key={number}>
            <label htmlFor={`hero-existing-chip-${number}`}>Thẻ kính có sẵn {number}</label>
            <input
              id={`hero-existing-chip-${number}`}
              maxLength={100}
              value={hero[`heroChip${number}`] || ""}
              placeholder="Để trống để ẩn thẻ"
              onChange={(event) => onChange({ [`heroChip${number}`]: event.target.value })}
            />
            {hero[`heroChip${number}`] && (
              <button
                type="button"
                className="admin-btn"
                onClick={() => onChange({ [`heroChip${number}`]: "" })}
              >
                Xóa thẻ {number}
              </button>
            )}
          </div>
        ))}
        {cards.map((card, index) => (
          <details open className="hero-card-editor" key={card.id || index}>
            <summary>
              Thẻ thêm {index + 1}: {card.text || "Chưa nhập nội dung"}
            </summary>
            <div className="builder-field">
              <label htmlFor={`hero-custom-chip-${index}`}>Nội dung thẻ {index + 1}</label>
              <input
                id={`hero-custom-chip-${index}`}
                maxLength={100}
                value={card.text || ""}
                placeholder="Nhập nội dung thẻ kính"
                onChange={(event) => edit(index, { text: event.target.value })}
              />
            </div>
            <div className="builder-field-row">
              {[
                ["x", "Vị trí ngang (%)", 50],
                ["y", "Vị trí dọc (%)", 50],
              ].map(([key, label, fallback]) => (
                <UnitNumber
                  key={key}
                  label={label}
                  min="0"
                  max="100"
                  value={card[key] ?? fallback}
                  onChange={(event) =>
                    edit(index, { [key]: Math.max(0, Math.min(100, Number(event.target.value))) })
                  }
                />
              ))}
            </div>
            <button
              type="button"
              className="admin-btn"
              onClick={() => onChange({ heroGlassCards: cards.filter((_, n) => n !== index) })}
            >
              Xóa thẻ thêm {index + 1}
            </button>
          </details>
        ))}
        <button
          type="button"
          className="admin-btn"
          disabled={cards.length >= 12}
          onClick={() =>
            onChange({
              heroGlassCards: [
                ...cards,
                {
                  id: crypto.randomUUID(),
                  text: "",
                  x: cards.length % 2 ? 75 : 25,
                  y: 35 + (cards.length % 3) * 15,
                },
              ],
            })
          }
        >
          Thêm thẻ kính
        </button>
      </SettingGroup>

      <SettingGroup title="Dải thẻ kính trên điện thoại">
        <label className="admin-check">
          <input
            type="checkbox"
            checked={mc.enabled !== false}
            onChange={(e) => patchMc({ enabled: e.target.checked })}
          />
          Hiện dải thẻ kính trên điện thoại (≤ 900px)
        </label>
        {cards.length > 0 && mc.enabled !== false && (
          <label className="admin-check">
            <input
              type="checkbox"
              checked={mc.showCustom === true}
              onChange={(e) => patchMc({ showCustom: e.target.checked })}
            />
            Hiện thêm các thẻ kính tùy chỉnh trên điện thoại
          </label>
        )}
        {mc.enabled !== false && (
          <>
            <SelectField
              label="Căn dải thẻ"
              value={mc.align || "center"}
              options={[
                { value: "center", label: "Căn giữa" },
                { value: "left", label: "Căn trái" },
                { value: "right", label: "Căn phải" },
              ]}
              onChange={(align) => patchMc({ align })}
            />
            <div className="builder-field-row">
              <UnitNumber
                label={"Cách trên (px)"}
                min="0"
                max="80"
                value={mc.marginTop ?? 16}
                onChange={(e) =>
                  patchMc({ marginTop: Math.max(0, Math.min(80, Number(e.target.value) || 0)) })
                }
              />
              <UnitNumber
                label={"Giãn giữa thẻ (px)"}
                min="4"
                max="28"
                value={mc.gap ?? 8}
                onChange={(e) => patchMc({ gap: Math.max(4, Math.min(28, Number(e.target.value) || 8)) })}
              />
            </div>
            <div className="builder-field-row">
              <UnitNumber
                label={"Đệm dọc (px)"}
                min="3"
                max="20"
                value={mc.padY ?? 7}
                onChange={(e) => patchMc({ padY: Math.max(3, Math.min(20, Number(e.target.value) || 7)) })}
              />
              <UnitNumber
                label={"Đệm ngang (px)"}
                min="8"
                max="32"
                value={mc.padX ?? 14}
                onChange={(e) => patchMc({ padX: Math.max(8, Math.min(32, Number(e.target.value) || 14)) })}
              />
            </div>
            <div className="builder-field-row">
              <UnitNumber
                label={"Bo góc thẻ (px)"}
                min="0"
                max="60"
                value={mc.borderRadius ?? 40}
                onChange={(e) =>
                  patchMc({ borderRadius: Math.max(0, Math.min(60, Number(e.target.value) || 0)) })
                }
              />
              <UnitNumber
                label={"Độ đậm nền kính (%)"}
                min="0"
                max="100"
                value={mc.bgOpacity ?? 86}
                onChange={(e) =>
                  patchMc({ bgOpacity: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })
                }
              />
            </div>
            <ColorField
              label="Màu nền thẻ kính"
              value={mc.backgroundColor || "#fffcfe"}
              onChange={(backgroundColor) => patchMc({ backgroundColor })}
            />
            <ColorField
              label="Màu viền thẻ kính"
              value={mc.borderColor || "#eabfd0"}
              onChange={(borderColor) => patchMc({ borderColor })}
            />
            <ColorField
              label="Màu biểu tượng (✦ ♡ ✧)"
              value={mc.iconColor || "#e2678f"}
              onChange={(iconColor) => patchMc({ iconColor })}
            />
            <StyleTypographyBlock
              title="Kiểu chữ chung dải thẻ điện thoại"
              style={mc.text || {}}
              onStyleChange={(patch) => patchMc({ text: { ...(mc.text || {}), ...patch } })}
            />
          </>
        )}
      </SettingGroup>
    </>
  );
}
