// Đánh giá từ khách đã mua: mời qua email sau khi đơn hoàn tất, khách gửi qua link có chữ ký,
// admin duyệt rồi mới hiển thị trên trang sản phẩm (gắn nhãn "Đã mua hàng").
import { createHmac, timingSafeEqual } from "node:crypto";
import { rateLimitSalt, reserveRequestBudget } from "./request-limits.js";

export const REVIEW_STATUSES = ["pending", "approved", "rejected"];
export const REVIEW_INVITE_DEFAULTS = Object.freeze({ enabled: true, delayDays: 5 });
const MAX_TEXT = 1500;
const uuid = (value) => typeof value === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
const millis = (value) => value?.toMillis?.() ?? (value ? new Date(value).getTime() : 0);

export function reviewInviteSettings(home = {}) {
  const raw = home?.reviewInvites || {};
  const days = Number(raw.delayDays);
  return { enabled: raw.enabled !== false, delayDays: Number.isInteger(days) && days >= 1 && days <= 30 ? days : REVIEW_INVITE_DEFAULTS.delayDays };
}

function secret(env) {
  const base = env?.REVIEW_LINK_SECRET?.trim() || rateLimitSalt(env);
  if (!base) throw Object.assign(new Error("review_link_secret_missing"), { status: 503 });
  return "orora-review:" + base;
}

export function reviewToken(orderId, env = process.env) {
  return createHmac("sha256", secret(env)).update(String(orderId)).digest("base64url").slice(0, 32);
}

export function validReviewToken(orderId, token, env = process.env) {
  if (!uuid(orderId) || typeof token !== "string" || token.length !== 32) return false;
  const a = Buffer.from(reviewToken(orderId, env));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function reviewUrl(origin, orderId, env = process.env) {
  const url = new URL("/danh-gia", origin);
  url.searchParams.set("o", orderId);
  url.searchParams.set("t", reviewToken(orderId, env));
  return url.href;
}

// Sản phẩm trong đơn (gộp trùng); dùng chung cho trang gửi đánh giá và kiểm tra khi gửi.
export function orderReviewItems(order = {}) {
  const list = Array.isArray(order.items) && order.items.length ? order.items : order.product ? [{ ...order.product, quantity: order.quantity }] : [];
  const seen = new Map();
  for (const item of list) {
    const id = typeof item?.id === "string" ? item.id : "";
    if (!id || seen.has(id)) continue;
    seen.set(id, { productId: id, name: String(item.name || "").replace(/\s*\(\+\d+ sản phẩm khác\)$/, "").slice(0, 200), image: String(item.image || ""), variantLabel: String(item.variantLabel || "").slice(0, 100) });
  }
  return [...seen.values()];
}

// "Nguyễn Minh Anh" → "Anh N." — đủ thân thiện, không lộ họ tên đầy đủ.
export function reviewDisplayName(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Khách hàng ORORA";
  if (parts.length === 1) return parts[0].slice(0, 40);
  return `${parts.at(-1).slice(0, 30)} ${parts[0][0].toUpperCase()}.`;
}

const fail = (status, message) => Object.assign(new Error(message), { status, publicError: true });

export function createReviewHandler({ getDb, env = process.env, now = () => Date.now() }) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store, private");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    try {
      if (!["GET", "POST"].includes(req.method)) { res.setHeader("Allow", "GET, POST"); throw fail(405, "Phương thức không được hỗ trợ."); }
      const source = req.method === "GET" ? req.query || {} : (() => {
        if (req.headers.origin !== new URL(env.NEWSLETTER_SITE_ORIGIN || "https://ororavn.com").origin) throw fail(403, "Vui lòng gửi đánh giá trực tiếp trên website ORORA.");
        if (!String(req.headers["content-type"] || "").startsWith("application/json")) throw fail(415, "Chỉ nhận dữ liệu JSON.");
        if (Number(req.headers["content-length"] || 0) > 16000) throw fail(413, "Nội dung quá dài.");
        let body;
        try { body = typeof req.body === "string" ? JSON.parse(req.body) : req.body; } catch { throw fail(400, "Dữ liệu không hợp lệ."); }
        if (!body || typeof body !== "object" || Buffer.byteLength(JSON.stringify(body)) > 16000) throw fail(400, "Dữ liệu không hợp lệ.");
        return body;
      })();
      const orderId = source.o, token = source.t;
      if (!validReviewToken(orderId, token, env)) throw fail(403, "Liên kết đánh giá không hợp lệ hoặc đã hết hạn. Vui lòng mở lại từ email ORORA.");
      const db = await getDb();
      const salt = rateLimitSalt(env);
      if (salt) {
        const wait = await reserveRequestBudget(db, req, { scope: "reviews", cost: 1, budget: 30, windowMs: 10 * 60000, now: now(), salt });
        if (wait) { res.setHeader("Retry-After", String(wait)); throw fail(429, "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút."); }
      }
      const orderRef = db.collection("orders").doc(orderId);
      const snap = await orderRef.get();
      if (!snap.exists) throw fail(404, "Không tìm thấy đơn hàng.");
      const order = snap.data();
      if (order.status !== "completed") throw fail(409, "Đơn hàng chưa hoàn tất nên chưa thể đánh giá.");
      const items = orderReviewItems(order);
      const reviewRefs = items.map((item) => db.collection("productReviews").doc(`${orderId}__${item.productId}`));
      const existing = reviewRefs.length ? await Promise.all(reviewRefs.map((ref) => ref.get())) : [];
      if (req.method === "GET") {
        return res.status(200).json({
          orderCode: order.code, displayName: reviewDisplayName(order.customer?.name),
          items: items.map((item, index) => {
            const saved = existing[index]?.exists ? existing[index].data() : null;
            return { ...item, ...(saved ? { review: { rating: saved.rating, text: saved.text, status: saved.status } } : {}) };
          }),
        });
      }
      const submitted = Array.isArray(source.reviews) ? source.reviews : [];
      const byId = new Map(items.map((item, index) => [item.productId, { item, index }]));
      const accepted = [];
      for (const entry of submitted.slice(0, 50)) {
        const match = byId.get(entry?.productId);
        if (!match) continue;
        const rating = Number(entry.rating);
        const text = typeof entry.text === "string" ? entry.text.replace(/\s+\n/g, "\n").trim().slice(0, MAX_TEXT) : "";
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw fail(400, "Chọn số sao từ 1 đến 5 cho mỗi sản phẩm.");
        if (text.length < 10) throw fail(400, "Viết vài dòng nhận xét (ít nhất 10 ký tự) để ORORA và khách khác tham khảo nhé.");
        const saved = existing[match.index];
        if (saved?.exists && saved.data().status !== "pending") continue; // Đã duyệt/từ chối: không sửa nữa.
        accepted.push({ ref: reviewRefs[match.index], item: match.item, rating, text });
      }
      if (!accepted.length) throw fail(400, "Chưa có đánh giá mới để gửi.");
      const at = new Date(now());
      const displayName = typeof source.displayName === "string" && source.displayName.trim() ? source.displayName.trim().slice(0, 40) : reviewDisplayName(order.customer?.name);
      await db.runTransaction(async (tx) => {
        for (const { ref, item, rating, text } of accepted) {
          tx.set(ref, { orderId, orderCode: order.code || "", productId: item.productId, productName: item.name, variantLabel: item.variantLabel, rating, text, displayName, verified: true, status: "pending", createdAt: at, updatedAt: at }, { merge: true });
        }
        tx.set(orderRef, { reviewInvite: { ...(order.reviewInvite || {}), submittedAt: at } }, { merge: true });
      });
      return res.status(200).json({ ok: true, count: accepted.length, message: "Cảm ơn bạn! Đánh giá sẽ hiển thị sau khi ORORA kiểm duyệt." });
    } catch (error) {
      const status = error.publicError ? error.status : 503;
      return res.status(status).json({ message: error.publicError ? error.message : "Chưa gửi được đánh giá. Vui lòng thử lại sau." });
    }
  };
}

// Gắn đánh giá đã duyệt vào danh mục công khai: tối đa 20 bài mới nhất mỗi sản phẩm + điểm trung bình.
export async function approvedReviewsByProduct(db) {
  const snap = await db.collection("productReviews").where("status", "==", "approved").limit(1000).get();
  const groups = new Map();
  for (const doc of snap.docs) {
    const review = doc.data();
    if (!groups.has(review.productId)) groups.set(review.productId, []);
    groups.get(review.productId).push({ id: doc.id, name: review.displayName || "Khách hàng ORORA", rating: review.rating, text: review.text, variantLabel: review.variantLabel || "", at: millis(review.approvedAt || review.createdAt), verified: true, ...(typeof review.reply === "string" && review.reply.trim() ? { reply: review.reply.trim() } : {}) });
  }
  const result = new Map();
  for (const [productId, list] of groups) {
    list.sort((a, b) => b.at - a.at);
    const total = list.reduce((sum, item) => sum + item.rating, 0);
    result.set(productId, { reviews: list.slice(0, 20), summary: { count: list.length, average: Math.round((total / list.length) * 10) / 10 } });
  }
  return result;
}
