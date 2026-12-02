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
  customHeader: false,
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
    caption: "Video mẫu minh họa bố cục Lookbook — tải video riêng ở mục Sản phẩm → Lookbook Video.",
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
    caption: "Có thể gắn trực tiếp link sản phẩm ngay dưới mỗi video ở trang chủ để khách bấm xem nhanh.",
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
    customHeader: src.customHeader === true,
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

export function countProductLookbookVideos(product) {
  const raw = product?.lookbook;
  if (!raw || typeof raw !== "object" || raw.enabled === false || raw.mode === "hidden" || raw.mode === "inherit") {
    return 0;
  }
  if (!Array.isArray(raw.items)) return 0;
  return raw.items.filter((item) => item?.enabled !== false && Boolean(safeVideoUrl(item?.videoUrl))).length;
}

/**
 * Tách độc lập hoàn toàn giữa Lookbook Trang chủ và Lookbook từng Sản phẩm:
 * - Trên trang thật (`preview = false`), chỉ sản phẩm nào có bộ video riêng (`product.lookbook`)
 *   mới hiển thị Lookbook trên trang Chi tiết SP (không lấy video từ Trang chủ sang).
 * - Trong Visual Builder (`preview = true`), nếu sản phẩm đang xem trước chưa có video riêng,
 *   hiển thị thẻ mẫu để quản trị viên vẫn chỉnh được kiểu chữ, khung và vị trí hiển thị.
 */
export function resolveProductLookbook(homeLookbook, product, { preview = false, design = {} } = {}) {
  const baseStyles = normalizeLookbook(homeLookbook);
  const ownRaw = product?.lookbook;
  const isDisabledForProduct =
    !ownRaw ||
    typeof ownRaw !== "object" ||
    ownRaw.enabled === false ||
    ownRaw.mode === "hidden" ||
    ownRaw.mode === "inherit";

  const own = !isDisabledForProduct ? normalizeLookbook(ownRaw) : null;
  const ownItems = own
    ? own.items.filter((item) => item.enabled !== false && (preview || safeVideoUrl(item.videoUrl)))
    : [];

  if (!preview && (!own || !ownItems.length)) {
    return null;
  }

  const { itemOverrides = {}, ...appearance } = design || {};
  if (!preview && appearance.showOnProductDetail === false) {
    return null;
  }

  const hasOwnAspect = Boolean(ownRaw && VALID_ASPECT_RATIOS.has(ownRaw.aspectRatio));
  const useOwnHeader = Boolean(ownRaw && ownRaw.customHeader === true);
  const sourceItems = ownItems.length ? ownItems : SAMPLE_LOOKBOOK_ITEMS.slice(0, 1);
  const overrides = itemOverrides[product?.id || product?.slug] || {};

  const pickStyle = (key) =>
    Object.keys(own?.[key] || {}).length ? own[key] : baseStyles[key];

  return {
    ...DEFAULT_LOOKBOOK,
    ...(own || {}),
    eyebrowStyle: pickStyle("eyebrowStyle"),
    headingStyle: pickStyle("headingStyle"),
    bodyStyle: pickStyle("bodyStyle"),
    cardTitleStyle: pickStyle("cardTitleStyle"),
    cardCaptionStyle: pickStyle("cardCaptionStyle"),
    card: pickStyle("card"),
    itemCard: pickStyle("itemCard"),
    ...appearance,
    ...(hasOwnAspect ? { aspectRatio: own.aspectRatio } : {}),
    ...(useOwnHeader && own
      ? {
          eyebrow: own.eyebrow,
          title: own.title,
          highlight: own.highlight,
          description: own.description,
        }
      : {}),
    showOnProductDetail: appearance.showOnProductDetail !== false,
    items: sourceItems.map((item) => ({
      ...item,
      ...itemOverrides._shared?.[item.id],
      ...overrides[item.id],
    })),
  };
}
