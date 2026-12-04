// Khách hàng gộp: mỗi người một dòng, gộp người đăng ký nhận tin (newsletterSubscribers) và người đặt hàng (orders).
// Khóa gộp là email; đơn cũ chưa có email được gộp theo SĐT (vào đúng người có cùng SĐT nếu người đó đã đặt bằng email).
export const CUSTOMER_VIP_SPEND = 1_000_000;
const DAY_MS = 86_400_000;

export const SUBSCRIPTION_LABELS = {
  active: "Đang nhận tin",
  paused: "Tạm ngưng",
  unsubscribed: "Đã hủy nhận tin",
  bounced: "Email bị trả lại",
  "": "Chưa đăng ký",
};
export const SOURCE_LABELS = { "website-newsletter": "Form đăng ký trên web", checkout: "Chọn nhận tin khi đặt hàng" };
export const WELCOME_LABELS = { accepted: "Đã gửi đi", pending: "Đang gửi", failed: "Gửi lỗi", unknown: "Cần kiểm tra" };

// Các nhóm xem nhanh (giống "saved views" của Shopify). Thứ tự = thứ tự nút lọc.
export const CUSTOMER_VIEWS = [
  ["all", "Tất cả"],
  ["subscribed", "Đang nhận tin"],
  ["buyers", "Đã mua"],
  ["leads", "Chưa mua"],
  ["repeat", "Mua lại"],
  ["vip", "VIP"],
  ["replenish", "Nên nhắc mua lại"],
  ["optedOut", "Không nhận tin"],
];
export const CUSTOMER_VIEW_HINTS = {
  subscribed: "Đồng ý nhận email quảng cáo và đang nhận",
  buyers: "Có ít nhất 1 đơn chưa hủy",
  leads: "Đăng ký nhận tin nhưng chưa có đơn nào",
  repeat: "Từ 2 đơn chưa hủy trở lên",
  vip: `Tổng giá trị đơn từ ${CUSTOMER_VIP_SPEND.toLocaleString("vi-VN")} đ`,
  replenish: "Đơn hoàn tất gần nhất cách đây 30–45 ngày và chưa đặt thêm",
  optedOut: "Tạm ngưng, đã hủy nhận tin hoặc email bị trả lại",
};
export const CUSTOMER_SORTS = [
  ["recent", "Hoạt động gần nhất"],
  ["spent", "Tổng giá trị cao nhất"],
  ["orders", "Nhiều đơn nhất"],
  ["name", "Tên A–Z"],
];

export const normalizeEmail = (value) => String(value || "").trim().toLowerCase();
export const normalizePhone = (value) => {
  const digits = String(value || "").replace(/\D+/g, "");
  return digits.startsWith("84") && digits.length >= 11 ? `0${digits.slice(2)}` : digits;
};
const orderValue = (order) => {
  if (typeof order.totalAmount === "number" && Number.isFinite(order.totalAmount)) return order.totalAmount;
  if (typeof order.subtotal === "number" && Number.isFinite(order.subtotal)) return order.subtotal;
  return null;
};
const blank = (key) => ({
  key, email: "", phone: "", name: "",
  subscriberId: "", subscription: "", source: "", subscribedAt: 0, welcome: "",
  orders: 0, cancelled: 0, quotes: 0, spent: 0, paid: 0,
  firstOrderAt: 0, lastOrderAt: 0, lastOrderId: "", lastOrderCode: "", lastCompletedAt: 0,
});

// subscribers: [{ id, email, status, source, subscribedAt, welcome }]
// orders: [{ id, code, status, createdAt, paymentStatus, totalAmount, subtotal, customer: { email, name, phone } }]
export function mergeCustomers({ subscribers = [], orders = [] } = {}) {
  const people = new Map();
  for (const subscriber of subscribers) {
    const email = normalizeEmail(subscriber.email);
    if (!email) continue;
    const person = blank(`e:${email}`);
    Object.assign(person, {
      email,
      subscriberId: String(subscriber.id || ""),
      subscription: String(subscriber.status || ""),
      source: String(subscriber.source || ""),
      subscribedAt: Number(subscriber.subscribedAt) || 0,
      welcome: String(subscriber.welcome || ""),
    });
    people.set(person.key, person);
  }
  // SĐT → email: để đơn không có email gộp vào đúng người đã từng đặt bằng email với cùng SĐT.
  const phoneToEmail = new Map();
  const ordered = [...orders].sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0));
  for (const order of ordered) {
    const email = normalizeEmail(order.customer?.email);
    const phone = normalizePhone(order.customer?.phone);
    if (email && phone) phoneToEmail.set(phone, email);
  }
  for (const order of ordered) {
    const email = normalizeEmail(order.customer?.email);
    const phone = normalizePhone(order.customer?.phone);
    const linked = email || (phone && phoneToEmail.get(phone)) || "";
    const key = linked ? `e:${linked}` : phone ? `p:${phone}` : "";
    if (!key) continue;
    const person = people.get(key) || blank(key);
    people.set(key, person);
    if (linked) person.email = linked;
    // Đơn mới hơn ghi đè tên / SĐT (vì duyệt từ cũ đến mới).
    if (order.customer?.name) person.name = String(order.customer.name).slice(0, 120);
    if (order.customer?.phone) person.phone = String(order.customer.phone).slice(0, 40);
    const at = Number(order.createdAt) || 0;
    person.orders += 1;
    if (!person.firstOrderAt || at < person.firstOrderAt) person.firstOrderAt = at;
    if (at >= person.lastOrderAt) { person.lastOrderAt = at; person.lastOrderId = String(order.id || ""); person.lastOrderCode = String(order.code || ""); }
    if (order.status === "cancelled") { person.cancelled += 1; continue; }
    if (order.status === "completed" && at > person.lastCompletedAt) person.lastCompletedAt = at;
    if (order.paymentStatus === "refunded") continue;
    const value = orderValue(order);
    if (value === null || value < 0) { person.quotes += 1; continue; }
    person.spent += value;
    if (order.paymentStatus === "paid") person.paid += value;
  }
  return [...people.values()].sort((a, b) => lastActivity(b) - lastActivity(a) || a.key.localeCompare(b.key));
}

export const lastActivity = (customer) => Math.max(customer.lastOrderAt || 0, customer.subscribedAt || 0);

export function customerFlags(customer, now = Date.now()) {
  const live = Math.max(0, customer.orders - customer.cancelled);
  const days = customer.lastCompletedAt ? Math.floor((now - customer.lastCompletedAt) / DAY_MS) : null;
  return {
    live,
    days,
    buyer: live > 0,
    repeat: live >= 2,
    vip: customer.spent >= CUSTOMER_VIP_SPEND,
    replenish: days !== null && days >= 30 && days <= 45 && customer.lastOrderAt <= customer.lastCompletedAt,
    subscribed: customer.subscription === "active",
    optedOut: ["paused", "unsubscribed", "bounced"].includes(customer.subscription),
    lead: Boolean(customer.subscriberId) && customer.orders === 0,
  };
}

// Loại khách: biết khách đến từ đâu (đăng ký nhận tin, đặt hàng) và mức mua (mua lại, VIP).
export function customerTypes(customer, flags = customerFlags(customer)) {
  const types = [];
  if (customer.subscriberId) types.push(customer.source === "checkout" ? ["checkout", "Nhận tin khi đặt"] : ["signup", "Đăng ký nhận tin"]);
  if (customer.orders > 0) types.push(["order", "Đặt hàng"]);
  if (flags.repeat) types.push(["repeat", "Mua lại"]);
  if (flags.vip) types.push(["vip", "VIP"]);
  if (flags.replenish) types.push(["replenish", `Nhắc mua lại · ${flags.days} ngày`]);
  return types;
}

export function matchesCustomerView(view, flags) {
  if (view === "subscribed") return flags.subscribed;
  if (view === "buyers") return flags.buyer;
  if (view === "leads") return flags.lead;
  if (view === "repeat") return flags.repeat;
  if (view === "vip") return flags.vip;
  if (view === "replenish") return flags.replenish;
  if (view === "optedOut") return flags.optedOut;
  return true;
}

const fold = (value) => String(value || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
export function matchesCustomerSearch(customer, query) {
  const text = fold(query).trim();
  if (!text) return true;
  if ([customer.email, customer.name, customer.lastOrderCode].some((value) => fold(value).includes(text))) return true;
  const digits = normalizePhone(query);
  return digits.length >= 3 && /^[\d\s+().-]+$/.test(query.trim()) && normalizePhone(customer.phone).includes(digits);
}

export function sortCustomers(list, sort) {
  const byName = (a, b) => (a.name || a.email || a.phone).localeCompare(b.name || b.email || b.phone, "vi", { sensitivity: "base" });
  return [...list].sort((a, b) => {
    if (sort === "spent") return b.spent - a.spent || lastActivity(b) - lastActivity(a);
    if (sort === "orders") return (b.orders - b.cancelled) - (a.orders - a.cancelled) || b.spent - a.spent;
    if (sort === "name") return byName(a, b);
    return lastActivity(b) - lastActivity(a) || a.key.localeCompare(b.key);
  });
}
