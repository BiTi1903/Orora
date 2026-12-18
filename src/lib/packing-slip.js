import { orderProductName } from "./product-options.js";
import { formatProductPrice, formatVnd, PAYMENT_LABELS } from "./commerce.js";

// Phiếu giao hàng in từ trang Đơn hàng. Chủ shop chỉnh nội dung và kiểu chữ ở Admin › Cài đặt › Phiếu giao hàng.
export const PACKING_SLIP_PAPERS = [
  ["A5", "A5 (148 × 210 mm)", "A5"],
  ["A4", "A4 (210 × 297 mm)", "A4"],
  ["A6", "A6 (105 × 148 mm)", "A6"],
  ["label", "Nhãn 100 × 150 mm (máy in nhãn)", "100mm 150mm"],
];
export const PACKING_SLIP_DEFAULTS = Object.freeze({
  title: "PHIẾU GIAO HÀNG",
  senderName: "ORORA",
  senderPhone: "",
  senderAddress: "",
  footer: "Cảm ơn bạn đã mua hàng tại ORORA.",
  paper: "A5",
  showPrices: true,
  showCustomerNote: true,
  showGift: true,
  showInternalNote: false,
  titleStyle: {},
  bodyStyle: {},
});
const TEXT_LIMITS = { title: 80, senderName: 120, senderPhone: 40, senderAddress: 300, footer: 500 };
const FLAGS = ["showPrices", "showCustomerNote", "showGift", "showInternalNote"];
const STYLE_KEYS = ["fontFamily", "fontSize", "fontWeight", "color", "textAlign", "fontStyle", "textTransform", "textDecoration", "letterSpacing", "lineHeight", "marginTop", "marginBottom"];

function cleanStyle(style) {
  if (!style || typeof style !== "object") return {};
  return Object.fromEntries(STYLE_KEYS.flatMap((key) => {
    const value = style[key];
    if (typeof value === "number" && Number.isFinite(value)) return [[key, value]];
    if (typeof value === "string" && value.trim() && value.length <= 200) return [[key, value.trim()]];
    return [];
  }));
}

export function normalizePackingSlip(saved) {
  const source = saved && typeof saved === "object" ? saved : {};
  const result = { ...PACKING_SLIP_DEFAULTS };
  for (const [key, limit] of Object.entries(TEXT_LIMITS)) {
    if (typeof source[key] === "string") result[key] = source[key].trim().slice(0, limit);
  }
  for (const key of FLAGS) if (typeof source[key] === "boolean") result[key] = source[key];
  if (PACKING_SLIP_PAPERS.some(([id]) => id === source.paper)) result.paper = source.paper;
  result.titleStyle = cleanStyle(source.titleStyle);
  result.bodyStyle = cleanStyle(source.bodyStyle);
  return result;
}

export const packingSlipPageSize = (paper) => (PACKING_SLIP_PAPERS.find(([id]) => id === paper) || PACKING_SLIP_PAPERS[0])[2];

export function packingSlipItems(order) {
  const items = Array.isArray(order?.items) && order.items.length
    ? order.items
    : order?.product ? [{ ...order.product, quantity: order.quantity }] : [];
  return items.map((item) => ({
    name: orderProductName(item),
    quantity: Number(item?.quantity) > 0 ? Number(item.quantity) : 1,
    price: formatProductPrice(item?.priceText) || "",
  }));
}

// Dòng tiền cho người giao: đơn đã thanh toán thì không thu; COD thu đúng tổng tiền.
export function packingSlipCollect(order) {
  if (order?.totalAmount === 0) return { amount: 0, text: "Không thu tiền" };
  if (["paid", "refunded"].includes(order?.paymentStatus)) return { amount: 0, text: "Đã thanh toán — không thu tiền" };
  const total = Number.isFinite(order?.totalAmount) ? order.totalAmount : null;
  if (order?.paymentMethod === "cod") return { amount: total, text: total === null ? "Thu hộ (COD): chưa chốt tổng tiền" : `Thu hộ (COD): ${formatVnd(total)}` };
  return { amount: null, text: `Chưa thanh toán (${PAYMENT_LABELS[order?.paymentMethod] || "khác"}) — kiểm tra trước khi giao` };
}
