// Chuẩn hóa giao diện một chạm cho trình chỉnh trang chủ:
// - đưa mọi font về 2 họ chữ thương hiệu (tiêu đề / nội dung),
// - đổi các nhãn tiếng Anh còn sót trên trang tiếng Việt.
// Hàm thuần: nhận cấu hình, trả về bản mới + danh sách thay đổi để admin xem trước rồi tự bấm Lưu.

export const POLISH_FONTS = Object.freeze({
  display: '"Cormorant Garamond", serif',
  body: '"Jost", sans-serif',
});

const DISPLAY_KEY = /(title(End|Start)?|heading|highlight|name|logo|statValue|accent)$/i;
// Tiêu đề nhỏ viết hoa (cột footer, nhãn) đọc rõ hơn với font nội dung.
const BODY_KEYS = new Set(["columnTitle", "label", "eyebrow", "reviewEyebrow", "reviewName"]);
const DISPLAY_PATHS = new Set(["philosophyStyles.text", "marqueeStyles.text"]);
const WRAPPERS = new Set(["style", "styles", "text"]);

// Khung giỏ hàng / form đặt hàng là giao diện thao tác: luôn dùng font nội dung cho dễ đọc.
const FUNCTIONAL_SCOPES = new Set(["purchaseOptions", "cart"]);

function fontRole(path) {
  if (path.some((part) => FUNCTIONAL_SCOPES.has(part))) return "body";
  const joined = path.filter((part) => typeof part === "string" && part !== "style").join(".");
  if (DISPLAY_PATHS.has(joined)) return "display";
  const key = [...path].reverse().find((part) => typeof part === "string" && !WRAPPERS.has(part)) || "";
  const bare = key.replace(/Style$/, "");
  if (BODY_KEYS.has(bare)) return "body";
  return DISPLAY_KEY.test(bare) ? "display" : "body";
}

const LABELS = {
  discover: "Khám phá",
  "discover more": "Khám phá thêm",
  product: "Sản phẩm",
  products: "Sản phẩm",
  shop: "Sản phẩm",
  scroll: "Cuộn",
  cart: "Giỏ hàng",
  home: "Trang chủ",
  "track order": "Tra cứu đơn",
  tracking: "Tra cứu đơn",
  contact: "Liên hệ",
  about: "Về ORORA",
  story: "Câu chuyện",
  view: "Xem chi tiết",
  xem: "Xem chi tiết",
  "buy now": "Mua ngay",
  "welcome to": "",
  "create something beautiful.": "",
  "create something beautiful": "",
};

// Chỉ những vị trí là nhãn giao diện; không đụng tên sản phẩm hay nội dung tự viết.
const LABEL_PATHS = [
  { path: ["heroButtonText"], name: "Nút Hero chính" },
  { path: ["shopButtonText"], name: "Nút Hero xem sản phẩm", map: { product: "Xem sản phẩm", products: "Xem sản phẩm", shop: "Xem sản phẩm" } },
  { path: ["heroScrollText"], name: "Chữ cuộn xuống ở Hero" },
  { path: ["heroEyebrow"], name: "Dòng nhỏ trên tiêu đề Hero" },
  { path: ["heroDescription"], name: "Mô tả Hero" },
  { path: ["collectionLabel"], name: "Nhãn khối sản phẩm" },
  { path: ["navStyles", "cart", "copy", "label"], name: "Nút giỏ hàng" },
  { path: ["navStyles", "mobile", "items", "*", "label"], name: "Thanh điều hướng dưới (điện thoại)" },
  { path: ["productCardStyles", "button", "text"], name: "Nút trên thẻ sản phẩm" },
];

function matchCase(original, next) {
  const letters = original.replace(/[^A-Za-z]/g, "");
  return letters.length > 1 && letters === letters.toUpperCase() ? next.toLocaleUpperCase("vi") : next;
}

function visitPath(node, path, trail, visit) {
  if (!node || typeof node !== "object") return;
  const [head, ...rest] = path;
  const keys = head === "*" ? (Array.isArray(node) ? node.map((_, index) => index) : []) : [head];
  for (const key of keys) {
    if (!rest.length) visit(node, key, [...trail, key]);
    else visitPath(node[key], rest, [...trail, key], visit);
  }
}

// Đoạn văn nhiều dòng (không phải tiêu đề, nhãn hay nút) cần giãn dòng thoáng, không giãn chữ, căn trái.
const PARAGRAPH_PATH = /(^|\.)(text|storyText|reviewText|description|body|itemBody|sloganBody|assuranceBody|bodyStyle|textBlocks(\.[^.]+)?)(\.style)?$/;
const NOT_PARAGRAPH = /(button|philosophyStyles|marqueeStyles|navStyles|heroStyles)/i;

function polishParagraph(style, path, changes) {
  const joined = path.join(".");
  if (!PARAGRAPH_PATH.test(joined) || NOT_PARAGRAPH.test(joined)) return;
  const before = {};
  if (typeof style.lineHeight === "number" && style.lineHeight < 1.4) { before.lineHeight = style.lineHeight; style.lineHeight = 1.6; }
  if (typeof style.letterSpacing === "number" && style.letterSpacing > 0.5) { before.letterSpacing = style.letterSpacing; style.letterSpacing = 0; }
  if (style.textAlign === "justify") { before.textAlign = style.textAlign; style.textAlign = "left"; }
  if (Object.keys(before).length) changes.push({ path: joined, before });
}

export function polishStorefront(home = {}) {
  const next = structuredClone(home || {});
  const fontChanges = [];
  const labelChanges = [];
  const readabilityChanges = [];

  const walk = (node, path) => {
    if (Array.isArray(node)) return node.forEach((child, index) => walk(child, [...path, index]));
    if (!node || typeof node !== "object") return;
    if (path.length) polishParagraph(node, path, readabilityChanges);
    for (const [key, value] of Object.entries(node)) {
      if (["translationSheet", "translations", "phraseOverrides", "chatSettings"].includes(key) && !path.length) continue;
      if (key === "fontFamily" && typeof value === "string") {
        if (!value.trim()) continue;
        const target = POLISH_FONTS[fontRole(path)];
        if (value !== target) {
          node[key] = target;
          fontChanges.push({ path: [...path, key].join("."), before: value, after: target });
        }
      } else if (value && typeof value === "object") {
        walk(value, [...path, key]);
      }
    }
  };
  walk(next, []);

  for (const { path, name, map } of LABEL_PATHS) {
    visitPath(next, path, [], (parent, key, fullPath) => {
      const value = parent[key];
      if (typeof value !== "string") return;
      const lookup = value.trim().toLowerCase();
      const replacement = map?.[lookup] ?? LABELS[lookup];
      if (replacement === undefined) return;
      const after = matchCase(value.trim(), replacement);
      if (after === value) return;
      parent[key] = after;
      labelChanges.push({ path: fullPath.join("."), name, before: value, after });
    });
  }

  return { next, fontChanges, labelChanges, readabilityChanges };
}

export function polishSummary({ fontChanges, labelChanges, readabilityChanges = [] }) {
  const lines = [];
  if (fontChanges.length) {
    const used = [...new Set(fontChanges.map((change) => change.before.split(",")[0].replace(/"/g, "").trim()))];
    lines.push(`Đổi ${fontChanges.length} vị trí chữ (đang dùng: ${used.join(", ")}) về 2 font thương hiệu: Cormorant Garamond cho tiêu đề, Jost cho nội dung.`);
  }
  if (readabilityChanges.length) {
    lines.push(`Làm thoáng ${readabilityChanges.length} đoạn văn: giãn dòng quá sát lên 1,6, bỏ giãn chữ, đổi căn đều hai bên thành căn trái.`);
  }
  for (const change of labelChanges) {
    lines.push(`${change.name}: “${change.before}” → ${change.after ? `“${change.after}”` : "(để trống, ẩn đi)"}`);
  }
  return lines;
}
