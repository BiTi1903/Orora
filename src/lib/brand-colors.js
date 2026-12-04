// Màu chung toàn website (Admin › Chỉnh giao diện › Màu & font chung, lưu ở navStyles.surfaces).
// Chỉ ghi đè biến CSS khi admin đã chọn màu; để trống thì giữ đúng bảng màu gốc.
export const BRAND_COLOR_DEFAULTS = Object.freeze({
  accent: "#b8446d",
  ink: "#3a1526",
  background: "#fffafc",
});

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const safe = (value) => (typeof value === "string" && HEX.test(value.trim()) ? value.trim() : "");
const mix = (color, percent, other) => `color-mix(in srgb, ${color} ${percent}%, ${other})`;

export function brandColorVariables(surfaces = {}) {
  const s = surfaces || {};
  const accent = safe(s.brandAccent);
  const ink = safe(s.brandInk);
  const background = safe(s.brandBackground);
  const vars = {};
  if (accent) {
    Object.assign(vars, {
      "--rose-deep": accent,
      "--rose": mix(accent, 78, "#ffffff"),
      "--rose-soft": mix(accent, 42, "#ffffff"),
      "--petal": mix(accent, 16, "#ffffff"),
      "--blush": mix(accent, 7, "#ffffff"),
      "--store-button-pink": accent,
      "--store-button-pink-dark": mix(accent, 86, "#000000"),
      "--line": mix(accent, 16, "transparent"),
    });
  }
  if (ink) {
    vars["--plum"] = ink;
    vars["--plum-soft"] = mix(ink, 66, "transparent");
  }
  if (background) vars["--bg"] = background;
  return vars;
}
