// Font chữ toàn site: mặc định mọi chữ dùng 2 họ chữ thương hiệu (tiêu đề / nội dung) theo vai trò,
// thay cho font chọn lẻ từng phần. Admin đổi 2 họ chữ hoặc chuyển sang "Tùy chỉnh từng phần" trong
// Giao diện web › Navbar › Font chữ toàn site (lưu ở navStyles.surfaces). Dữ liệu đã lưu không bị sửa:
// trang thật và bản xem trước áp quy tắc này lúc hiển thị.

export const BRAND_FONT_DEFAULTS = Object.freeze({
  fontMode: "brand",
  fontDisplay: '"Cormorant Garamond", serif',
  fontBody: '"Jost", sans-serif',
});

export function brandTypography(surfaces = {}) {
  const s = surfaces || {};
  return {
    mode: s.fontMode === "custom" ? "custom" : "brand",
    display: typeof s.fontDisplay === "string" && s.fontDisplay.trim() ? s.fontDisplay : BRAND_FONT_DEFAULTS.fontDisplay,
    body: typeof s.fontBody === "string" && s.fontBody.trim() ? s.fontBody : BRAND_FONT_DEFAULTS.fontBody,
  };
}

const DISPLAY_KEY = /(title(End|Start)?|heading|highlight|name|logo|statValue|accent)$/i;
// Tiêu đề nhỏ viết hoa (cột footer, nhãn, tên người đánh giá) đọc rõ hơn với font nội dung.
const BODY_KEYS = new Set(["columnTitle", "label", "eyebrow", "reviewEyebrow", "reviewName", "purchaseHeading"]);
const DISPLAY_PATHS = new Set(["philosophyStyles.text", "marqueeStyles.text"]);
const WRAPPERS = new Set(["style", "styles", "text"]);
// Giỏ hàng / form đặt hàng / khung chat là giao diện thao tác: luôn dùng font nội dung.
const FUNCTIONAL_SCOPES = new Set(["purchaseOptions", "cart", "chatSettings"]);
const SKIP_KEYS = new Set(["translationSheet", "translations", "phraseOverrides"]);

export function fontRole(path) {
  if (path.some((part) => FUNCTIONAL_SCOPES.has(part))) return "body";
  const joined = path.filter((part) => typeof part === "string" && part !== "style").join(".");
  if ([...DISPLAY_PATHS].some((item) => joined === item || joined.endsWith("." + item))) return "display";
  const key = [...path].reverse().find((part) => typeof part === "string" && !WRAPPERS.has(part)) || "";
  const bare = key.replace(/Style$/, "");
  if (BODY_KEYS.has(bare)) return "body";
  return DISPLAY_KEY.test(bare) ? "display" : "body";
}

// Đoạn văn nhiều dòng cần giãn dòng thoáng, không giãn chữ, căn trái.
const PARAGRAPH_PATH = /(^|\.)(text|storyText|reviewText|description|body|itemBody|sloganBody|assuranceBody|bodyStyle|textBlocks(\.[^.]+)?)(\.style)?$/;
const NOT_PARAGRAPH = /(button|philosophyStyles|marqueeStyles|navStyles|heroStyles|ticker|philosophy)/i;

function polishParagraph(style, path) {
  const joined = path.join(".");
  if (!PARAGRAPH_PATH.test(joined) || NOT_PARAGRAPH.test(joined)) return;
  if (typeof style.lineHeight === "number" && style.lineHeight < 1.4) style.lineHeight = 1.6;
  if (typeof style.letterSpacing === "number" && style.letterSpacing > 0.5) style.letterSpacing = 0;
  if (style.textAlign === "justify") style.textAlign = "left";
}

const cache = new WeakMap();

// Trả về bản đã áp font thương hiệu (không sửa đối tượng gốc). Chế độ "custom" trả nguyên dữ liệu.
export function applyBrandTypography(content, surfaces, { scope = [] } = {}) {
  if (!content || typeof content !== "object") return content;
  const settings = brandTypography(surfaces);
  if (settings.mode === "custom") return content;
  const key = `${settings.display}|${settings.body}|${scope.join(".")}`;
  const hit = cache.get(content);
  if (hit?.key === key) return hit.value;
  const fonts = { display: settings.display, body: settings.body };
  const visit = (node, path) => {
    if (Array.isArray(node)) return node.map((child, index) => visit(child, [...path, index]));
    if (!node || typeof node !== "object" || node instanceof Date) return node;
    const out = {};
    for (const [name, value] of Object.entries(node)) {
      if (!path.length && SKIP_KEYS.has(name)) out[name] = value;
      else if (name === "fontFamily" && typeof value === "string") out[name] = value.trim() ? fonts[fontRole(path)] : value;
      else out[name] = value && typeof value === "object" ? visit(value, [...path, name]) : value;
    }
    if (path.length) polishParagraph(out, path);
    return out;
  };
  const value = visit(content, scope);
  cache.set(content, { key, value });
  return value;
}
