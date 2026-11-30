export const LOOKBOOK_ASPECT_OPTIONS = [
  ["9/16", "Dọc 9:16 (Reels / TikTok)"],
  ["2/3", "Dọc 2:3 (Ảnh đứng)"],
  ["3/4", "Dọc 3:4 (Chân dung)"],
  ["4/5", "Dọc 4:5 (Tạp chí)"],
  ["1/1", "Vuông 1:1"],
  ["4/3", "Ngang 4:3"],
  ["3/2", "Ngang 3:2"],
  ["16/9", "Ngang 16:9 (Full HD)"],
  ["21/9", "Ngang 21:9 (Điện ảnh)"],
];

const VALID_ASPECT_RATIOS = new Set(LOOKBOOK_ASPECT_OPTIONS.map(([value]) => value));

export const LOOKBOOK_WIDTH_OPTIONS = [
  ["full", "Tràn gần hết màn hình (96%)"],
  ["wide", "Rộng (1360px)"],
  ["standard", "Tiêu chuẩn (1180px)"],
];

export const DEFAULT_LOOKBOOK = {
  enabled: true,
  showOnProductDetail: true,
  eyebrow: "LOOKBOOK",
  title: "Cảm nhận chân thực",
  highlight: "từng giọt tinh chất",
  description: "Khám phá chất sản phẩm mịn nhẹ, cách sử dụng và trải nghiệm thực tế cùng ORORA.",
  aspectRatio: "9/16",
  columnsDesktop: 3,
  containerWidth: "full",
  items: [],
  eyebrowStyle: {},
  headingStyle: {},
  bodyStyle: {},
  cardTitleStyle: {},
  cardCaptionStyle: {},
  card: {},
  itemCard: {},
};

export const SAMPLE_LOOKBOOK_ITEMS = [
  {
    id: "sample-1",
    tag: "Texture",
    title: "Sương mịn dịu nhẹ trên da",
    caption: "Video mẫu minh họa bố cục Lookbook — tải video của bạn ở khung bên phải.",
    videoUrl: "",
    posterUrl: "",
    productSlug: "",
    enabled: true,
  },
  {
    id: "sample-2",
    tag: "Ritual",
    title: "Chu trình chăm sóc buổi sáng",
    caption: "Tự động xếp 3 cột trên máy tính và vuốt ngang mượt như Story trên điện thoại.",
    videoUrl: "",
    posterUrl: "",
    productSlug: "",
    enabled: true,
  },
  {
    id: "sample-3",
    tag: "Review",
    title: "Cảm nhận thực tế từ khách hàng",
    caption: "Có thể gắn trực tiếp link sản phẩm ngay dưới mỗi video để khách bấm xem nhanh.",
    videoUrl: "",
    posterUrl: "",
    productSlug: "",
    enabled: true,
  },
];

export function normalizeLookbook(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const aspectRatio = VALID_ASPECT_RATIOS.has(src.aspectRatio) ? src.aspectRatio : DEFAULT_LOOKBOOK.aspectRatio;
  const cols = Number(src.columnsDesktop);
  const columnsDesktop = [1, 2, 3, 4].includes(cols) ? cols : DEFAULT_LOOKBOOK.columnsDesktop;
  const containerWidth = ["full", "wide", "standard"].includes(src.containerWidth) ? src.containerWidth : DEFAULT_LOOKBOOK.containerWidth;
  const items = Array.isArray(src.items)
    ? src.items.map((item, idx) => ({
        id: String(item?.id || `lb-${idx + 1}`),
        tag: String(item?.tag || ""),
        title: String(item?.title || ""),
        caption: String(item?.caption || ""),
        videoUrl: String(item?.videoUrl || ""),
        posterUrl: String(item?.posterUrl || ""),
        aspectRatio: VALID_ASPECT_RATIOS.has(item?.aspectRatio) ? item.aspectRatio : "",
        productId: String(item?.productId || ""),
        enabled: item?.enabled !== false,
      }))
    : [];
  return {
    ...DEFAULT_LOOKBOOK,
    ...src,
    enabled: src.enabled !== false,
    showOnProductDetail: src.showOnProductDetail !== false,
    aspectRatio,
    columnsDesktop,
    containerWidth,
    items,
  };
}

export function productLookbookMode(raw) {
  if (!raw || typeof raw !== "object") return "inherit";
  if (raw.mode === "hidden" || raw.enabled === false) return "hidden";
  if (raw.mode === "inherit") return "inherit";
  if (raw.mode === "custom") return "custom";
  return Array.isArray(raw.items) && raw.items.length > 0 ? "custom" : "inherit";
}

export function safeVideoUrl(url) {
  const raw = String(url || "").trim();
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.href : "";
  } catch {
    return "";
  }
}

export function lookbookItemsForProduct(lookbook, product, { preview = false } = {}) {
  const lb = normalizeLookbook(lookbook);
  const enabledItems = lb.items.filter((item) => item.enabled !== false && (preview || safeVideoUrl(item.videoUrl)));
  if (!product) return enabledItems;
  const keys = new Set([product.id, product.slug].filter(Boolean));
  const matched = enabledItems.filter((item) => item.productId && keys.has(item.productId));
  return matched.length ? matched : enabledItems;
}

function productLookbookSource(homeLookbook, product, { preview = false } = {}) {
  const base = normalizeLookbook(homeLookbook);
  const ownRaw = product?.lookbook;
  const mode = productLookbookMode(ownRaw);
  if (mode === "hidden") return null;
  if (mode === "custom" && ownRaw && typeof ownRaw === "object") {
    const own = normalizeLookbook(ownRaw);
    const ownItems = own.items.filter((item) => item.enabled !== false && (preview || safeVideoUrl(item.videoUrl)));
    if (ownItems.length) {
      return {
        ...base,
        ...own,
        eyebrowStyle: Object.keys(own.eyebrowStyle || {}).length ? own.eyebrowStyle : base.eyebrowStyle,
        headingStyle: Object.keys(own.headingStyle || {}).length ? own.headingStyle : base.headingStyle,
        bodyStyle: Object.keys(own.bodyStyle || {}).length ? own.bodyStyle : base.bodyStyle,
        cardTitleStyle: Object.keys(own.cardTitleStyle || {}).length ? own.cardTitleStyle : base.cardTitleStyle,
        cardCaptionStyle: Object.keys(own.cardCaptionStyle || {}).length ? own.cardCaptionStyle : base.cardCaptionStyle,
        card: Object.keys(own.card || {}).length ? own.card : base.card,
        itemCard: Object.keys(own.itemCard || {}).length ? own.itemCard : base.itemCard,
        showOnProductDetail: true,
        items: ownItems,
      };
    }
  }
  return base;
}


export function resolveProductLookbook(homeLookbook, product, { preview = false, design = {} } = {}) {
  const source = productLookbookSource(homeLookbook, product, { preview });
  if (!source) return null;
  const { itemOverrides = {}, ...appearance } = design || {};
  const overrides = itemOverrides[product?.id || product?.slug] || {};
  return {
    ...source, ...appearance,
    items: source.items.map(item => ({ ...item, ...itemOverrides._shared?.[item.id], ...overrides[item.id] })),
  };
}
