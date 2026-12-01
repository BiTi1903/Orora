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
  ["compact", "Gọn sắc nét (920px — hợp 1 video ngang)"],
];

export const LOOKBOOK_HOME_PLACEMENT_OPTIONS = [
  ["afterCollection", "Ngay sau danh sách Sản phẩm (Khuyên dùng)"],
  ["beforeCollection", "Trước danh sách Sản phẩm (Sau Câu chuyện)"],
  ["beforeReviews", "Ngay trước mục Đánh giá khách hàng"],
];

export const LOOKBOOK_SECTION_STYLE_OPTIONS = [
  ["seamless", "Trải thoáng đồng bộ nền trang"],
  ["boxed", "Đóng khung thẻ nổi"],
];

export const LOOKBOOK_MOBILE_PLACEMENT_OPTIONS = [
  ["afterPurchase", "Ngay dưới khung Mua hàng (Khuyên dùng)"],
  ["afterInformation", "Sau phần Thông tin chi tiết sản phẩm"],
  ["bottom", "Cuối trang (cùng Khám phá thêm)"],
  ["hidden", "Tạm ẩn Lookbook trên điện thoại"],
];

export const LOOKBOOK_DETAIL_LAYOUT_OPTIONS = [
  ["carousel", "Chuyển từng video gọn gàng (1/N)"],
  ["stack", "Xếp dọc tất cả video"],
];

const VALID_HOME_PLACEMENTS = new Set(LOOKBOOK_HOME_PLACEMENT_OPTIONS.map(([v]) => v));
const VALID_SECTION_STYLES = new Set(LOOKBOOK_SECTION_STYLE_OPTIONS.map(([v]) => v));
const VALID_MOBILE_PLACEMENTS = new Set(LOOKBOOK_MOBILE_PLACEMENT_OPTIONS.map(([v]) => v));
const VALID_DETAIL_LAYOUTS = new Set(LOOKBOOK_DETAIL_LAYOUT_OPTIONS.map(([v]) => v));

export const DEFAULT_LOOKBOOK = {
  enabled: true,
  showOnProductDetail: true,
  showHeaderOnDetail: true,
  homePlacement: "afterCollection",
  sectionStyle: "seamless",
  mobilePlacement: "afterPurchase",
  detailLayout: "carousel",
  eyebrow: "LOOKBOOK",
  title: "Cảm nhận chân thực",
  highlight: "từng giọt tinh chất",
  description: "Khám phá chất sản phẩm mịn nhẹ, cách sử dụng và trải nghiệm thực tế cùng ORORA.",
  aspectRatio: "9/16",
  columnsDesktop: 3,
  containerWidth: "standard",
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
    caption: "Tự động xếp cột trên máy tính và vuốt ngang mượt như Story trên điện thoại.",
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
  const containerWidth = ["full", "wide", "standard", "compact"].includes(src.containerWidth)
    ? src.containerWidth
    : DEFAULT_LOOKBOOK.containerWidth;
  const homePlacement = VALID_HOME_PLACEMENTS.has(src.homePlacement) ? src.homePlacement : DEFAULT_LOOKBOOK.homePlacement;
  const sectionStyle = VALID_SECTION_STYLES.has(src.sectionStyle) ? src.sectionStyle : DEFAULT_LOOKBOOK.sectionStyle;
  const mobilePlacement = VALID_MOBILE_PLACEMENTS.has(src.mobilePlacement) ? src.mobilePlacement : DEFAULT_LOOKBOOK.mobilePlacement;
  const detailLayout = VALID_DETAIL_LAYOUTS.has(src.detailLayout) ? src.detailLayout : DEFAULT_LOOKBOOK.detailLayout;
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
    showHeaderOnDetail: src.showHeaderOnDetail !== false,
    aspectRatio,
    columnsDesktop,
    containerWidth,
    homePlacement,
    sectionStyle,
    mobilePlacement,
    detailLayout,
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
        _isCustomSource: true,
        _hasOwnAspect: VALID_ASPECT_RATIOS.has(ownRaw.aspectRatio),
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
  return { ...base, _isCustomSource: false, _hasOwnAspect: false };
}

export function resolveProductLookbook(homeLookbook, product, { preview = false, design = {} } = {}) {
  const source = productLookbookSource(homeLookbook, product, { preview });
  if (!source) return null;
  const { _isCustomSource, _hasOwnAspect, ...cleanSource } = source;
  const { itemOverrides = {}, ...appearance } = design || {};
  const overrides = itemOverrides[product?.id || product?.slug] || {};
  const merged = {
    ...cleanSource,
    ...appearance,
    // Keep a product's own explicit aspectRatio unless overridden per-item
    ...(_isCustomSource && _hasOwnAspect ? { aspectRatio: cleanSource.aspectRatio } : {}),
    items: cleanSource.items.map((item) => ({
      ...item,
      ...itemOverrides._shared?.[item.id],
      ...overrides[item.id],
    })),
  };
  return merged;
}
