import { paymentReview } from "./payment-state.js";
// Tạo đơn của khách (website): kiểm tra dữ liệu, tính khuyến mãi/phí giao, giữ tồn kho, tạo link PayOS, gửi thư.
import { dispatchZalo, setupTransferRequest } from "./zalo-orders.js";
import { promotionCode, promotionDiscount } from "./promotions.js";
import { validOrderPhone } from "../src/lib/order-phone.js";
import { MAX_ORDER_QUANTITY, productVolumeOptions, selectedVolumeOption, validateVolumeOptions, volumePriceText } from "../src/lib/product-options.js";
import { resolveDeliveryAddress } from "./addresses.js";
import { shippingFeeFor } from "../src/lib/shipping.js";
import { allocateOrderCode } from "./order-code.js";
import { inventoryDocId, prepareOrderInventoryReservation } from "./inventory.js";
import { sendOrderConfirmation, validOrderEmail } from "./order-mail.js";
import { cartReminderSettings, cleanDraftItems, HOUR } from "./cart-reminders.js";
import { parseVndPrice, sameVndPrice, availablePaymentMethods, PAYMENT_LABELS } from "../src/lib/commerce.js";
import { evaluateRateLimit, rateLimitDocRef, rateLimitSalt, reserveRequestBudget } from "./request-limits.js";
import { allocatePayosOrderCode, createPayosPaymentLink, payosConfigured } from "./payos.js";
import { isUuid as uuid, sha256 as hash, millis } from "./values.js";
import { cancelUnpaidOrder, cronAuthorized, runCartReminders, runDueJobs, runPaymentReminders, runReviewInvites, runUnpaidAutoCancel } from "./order-jobs.js";
import { handlePayosWebhook } from "./order-payos-webhook.js";
import { canonicalPromoMailbox, readBody } from "./order-shared.js";

const orderCreatedPayload = (result, mailStatus) => ({
  ...(result.transferNote ? { transferNote: result.transferNote } : {}),
  code: result.code,
  productName: result.product.name,
  quantity: result.quantity,
  variantLabel: result.product.variantLabel || "",
  variantId: result.product.variantId || "",
  ...(Array.isArray(result.items) && result.items.length ? { items: result.items } : {}),
  mailStatus,
  subtotal: result.subtotal,
  shippingFee: result.shippingFee ?? null,
  ...(result.promotionCode ? {promotionCode:result.promotionCode,discount:result.discount} : {}),
  totalAmount: result.totalAmount ?? null,
  paymentMethod: result.paymentMethod,
  paymentStatus: result.paymentStatus || "unpaid",
  status: result.status, paymentReview: paymentReview(result),
  ...(result.paymentLinkState ? {paymentLinkState:result.paymentLinkState} : {}),
  ...(result.status !== "cancelled" && result.paymentStatus === "unpaid" && !paymentReview(result) && result.payos?.qrCode ? { payos: Object.fromEntries(["qrCode","bin","accountNumber","accountName","amount","description","checkoutUrl","orderCode"].map(key=>[key,result.payos[key]])) } : {}),
  message: result.totalAmount === 0 ? "Không cần thanh toán" : result.shippingFee == null ? "Đã nhận đơn hàng. ORORA sẽ liên hệ xác nhận sản phẩm, phí giao hàng và cách thanh toán." : result.paymentMethod === "bank_transfer" ? "Đã nhận đơn hàng. Vui lòng chuyển khoản theo thông tin bên dưới, ORORA sẽ tự xác nhận khi nhận được tiền." : "Đã nhận đơn hàng. ORORA sẽ liên hệ xác nhận và hỗ trợ thanh toán.",
});
export function createOrderHandler({ getDb, sendMail, notifyStore, schedule, env = process.env, now = () => Date.now(), chooseCodeIndex, fetchImpl }) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (req.method === "GET" && req.query?.dispatchZalo === "1") {
      if (!env.CRON_SECRET || req.headers.authorization !== "Bearer " + env.CRON_SECRET) return res.status(403).json({ message: "Không có quyền chạy lịch." });
      try { return res.status(200).json(await dispatchZalo({ db: await getDb(), env, fetchImpl })); }
      catch { return res.status(503).json({ message: "Chưa xử lý được thông báo Zalo." }); }
    }
    const runners = { dispatchCartReminders: [runCartReminders, "thư nhắc giỏ hàng"], dispatchReviewInvites: [runReviewInvites, "thư mời đánh giá"], dispatchPaymentReminders: [runPaymentReminders, "nhắc thanh toán"], dispatchUnpaidCancel: [runUnpaidAutoCancel, "hủy đơn quá hạn thanh toán"] };
    const runnerKey = req.method === "GET" ? Object.keys(runners).find((key) => req.query?.[key] === "1") : null;
    if (runnerKey) {
      if (!cronAuthorized(req, env)) return res.status(403).json({ message: "Không có quyền chạy lịch." });
      try { return res.status(200).json(await runners[runnerKey][0]({ db: await getDb(), sendMail, env, now, fetchImpl })); }
      catch { return res.status(503).json({ message: "Chưa xử lý được " + runners[runnerKey][1] + "." }); }
    }
    // Lịch chung: dịch vụ hẹn giờ ngoài gọi kèm CRON_SECRET; website gọi "tick" (không cần khóa bí mật, có khóa 1 phút).
    if (req.method === "GET" && (req.query?.dispatchDue === "1" || req.query?.tick === "1")) {
      if (req.query.dispatchDue === "1" && !cronAuthorized(req, env)) return res.status(403).json({ message: "Không có quyền chạy lịch." });
      try {
        // getDb có thể trả thẳng đối tượng (không phải Promise) trên máy chủ thật.
        const task = Promise.resolve().then(() => getDb()).then((db) => runDueJobs({ db, sendMail, env, now, fetchImpl }));
        if (req.query.tick === "1" && schedule) {
          const background = task.catch(() => console.error("Due jobs tick failed"));
          try { schedule(background); } catch { await background; }
          return res.status(202).json({ ok: true });
        }
        const result = await task;
        return res.status(200).json(req.query.tick === "1" ? { ok: true } : result);
      } catch { return res.status(503).json({ message: "Chưa xử lý được lịch." }); }
    }
    if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ message: "Chỉ nhận đơn bằng POST." }); }
    try {
      if (req.query?.payosWebhook === "1") {
        return await handlePayosWebhook({ req, res, getDb, sendMail, notifyStore, env, now });
      }
      const body = readBody(req, env, 24000);
      if (body.action === "saveCheckoutDraft") {
        const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
        const items = cleanDraftItems(body.items);
        const revision = body.revision ?? 0;
        const clear = body.clear === true;
        if (!uuid(body.draftId) || !Number.isSafeInteger(revision) || revision < 0 ||
            (clear ? revision === 0 : !validOrderEmail(email) || !items.length)) return res.status(400).json({ message: "Nháp đơn không hợp lệ." });
        const db = await getDb();
        const settings = cartReminderSettings((await db.collection("settings").doc("home").get()).data());
        if (!settings.enabled && !clear) return res.status(200).json({ ok: true, disabled: true });
        const salt = rateLimitSalt(env);
        if (salt) {
          const wait = await reserveRequestBudget(db, req, { scope: "checkout-draft", cost: 1, budget: 20, windowMs: 10 * 60000, now: now(), salt });
          if (wait) return res.status(200).json({ ok: true, throttled: true });
        }
        const ref = db.collection("checkoutDrafts").doc(body.draftId);
        const at = new Date(now());
        await db.runTransaction(async (tx) => {
          const [draft, order] = await tx.getAll(ref, db.collection("orders").doc(body.draftId));
          if (order.exists || draft.data()?.reminder?.sentAt) return; // Đã đặt hoặc đã nhắc: không ghi đè.
          const previous = draft.data()?.revision || 0;
          if (previous && revision <= previous) return;
          // Keep a revision even if the clear reaches Firestore before the first save.
          if (clear) {
            tx.set(ref, { revision, cleared: true, updatedAt: at, expiresAt: new Date(now() + 14 * 24 * HOUR) });
            return;
          }
          const name = typeof body.name === "string" ? body.name.trim().slice(0, 100) : "";
          tx.set(ref, { revision, cleared: false, email, name, items, ...(draft.data()?.reminder?.skipped === "unavailable" ? { reminder: null } : {}), updatedAt: at, expiresAt: new Date(now() + 14 * 24 * HOUR), ...(draft.data()?.createdAt ? {} : { createdAt: at }) }, { merge: true });
        });
        return res.status(200).json({ ok: true });
      }
      if (body.action === "quotePromotion") {
        const code = promotionCode(body.code);
        const db = await getDb();
        const quoteSalt = rateLimitSalt(env);
        if (quoteSalt) {
          const wait = await reserveRequestBudget(db, req, { scope: "promo-quote", cost: 1, budget: 10, windowMs: 10 * 60000, now: now(), salt: quoteSalt });
          if (wait) {
            res.setHeader("Retry-After", String(wait));
            return res.status(429).json({ message: "Bạn đã thử mã ưu đãi quá nhiều lần. Vui lòng thử lại sau ít phút." });
          }
        }
        const promoRef = db.collection("promotions").doc(code);
        const snap = await promoRef.get();
        const rule = snap.data();
        const discount = promotionDiscount(rule, body.subtotal, now());
        const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
        if (rule?.perEmail && validOrderEmail(rawEmail)) {
          const mailbox = canonicalPromoMailbox(rawEmail);
          const redemptions = promoRef.collection("redemptions");
          let used = (await redemptions.doc(hash(mailbox)).get()).data()?.used || 0;
          if (mailbox !== rawEmail) {
            used += (await redemptions.doc(hash(rawEmail)).get()).data()?.used || 0;
          }
          if (used >= rule.perEmail) {
            throw Object.assign(new Error("Email này đã dùng hết lượt ưu đãi."), { status: 400 });
          }
        }
        return res.status(200).json({ code, discount });
      }
      if (body.action === "cancelUnpaidOrder") {
        if (!uuid(body.requestId)) return res.status(400).json({ message: "Mã phiên đơn hàng không hợp lệ." });
        const db = await getDb();
        const salt = rateLimitSalt(env);
        if (salt) {
          const wait = await reserveRequestBudget(db, req, { scope: "cancel-unpaid", cost: 1, budget: 10, windowMs: 10 * 60000, now: now(), salt });
          if (wait) { res.setHeader("Retry-After", String(wait)); return res.status(429).json({ message: "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút." }); }
        }
        const snap = await db.collection("orders").doc(body.requestId).get();
        if (snap.exists && now() - millis(snap.data().createdAt) > 24 * HOUR) return res.status(409).json({ message: "Đơn đã quá 24 giờ. Vui lòng liên hệ ORORA để hủy đơn." });
        try {
          const result = await cancelUnpaidOrder({ db, orderId: body.requestId, env, now, fetchImpl, sendMail, reason: "customer" });
          if (result.state === "missing") return res.status(404).json({ message: "Không tìm thấy đơn hàng." });
          if (result.state === "paid") return res.status(200).json({ state: "paid", paymentStatus: "paid", message: "ORORA đã nhận được thanh toán nên đơn được giữ lại." });
          if (result.state === "preparing") return res.status(409).json({ message: "Đang chuẩn bị mã QR. Vui lòng thử lại sau ít giây." });
          if (result.state === "processing" || result.state === "underpaid")
            return res.status(200).json({ state: result.state, paymentStatus: "unpaid" });
          if (result.state === "kept") return res.status(409).json({ state: "kept", message: "Đơn đã được ORORA xử lý nên không hủy được tại đây. Vui lòng liên hệ ORORA." });
          return res.status(200).json({ state: "cancelled", message: "Đã hủy đơn. Sản phẩm đã được trả lại kho." });
        } catch {
          return res.status(503).json({ message: "Chưa kiểm tra được thanh toán nên chưa hủy đơn. Vui lòng thử lại sau ít phút." });
        }
      }
      if (body.action === "checkPaymentStatus") {
        if (!uuid(body.requestId)) return res.status(400).json({ message: "Mã phiên đơn hàng không hợp lệ." });
        const db = await getDb();
        const orderRef = db.collection("orders").doc(body.requestId);
        const snap = await orderRef.get();
        if (!snap.exists) return res.status(404).json({ message: "Không tìm thấy đơn hàng." });
        const d = snap.data();
        if (d.status !== "cancelled" && d.paymentStatus === "unpaid" && d.paymentLinkState === "pending" && now() - millis(d.createdAt) > 30000) {
          // The background link task did not finish: persist the static VietQR fallback
          // and send the confirmation mail it would have sent.
          // Chỉ một bên được chuyển đơn khỏi "pending": ai ghi trước thì thắng. Luôn trả trạng thái mới nhất
          // đọc trong transaction (có thể tác vụ nền vừa ghi link PayOS "ready").
          const { switched, latest } = await db.runTransaction(async (tx) => {
            const current = (await tx.get(orderRef)).data() || {};
            if (current.paymentLinkState !== "pending" || current.status === "cancelled" || current.paymentStatus !== "unpaid") return { switched: false, latest: current };
            tx.set(orderRef, { paymentLinkState: "manual", unpaidAutoCancel: false }, { merge: true });
            return { switched: true, latest: { ...current, paymentLinkState: "manual", unpaidAutoCancel: false } };
          });
          Object.assign(d, latest);
          if (switched && sendMail && d.confirmationMail?.state === "awaiting_payment") {
            const mail = sendOrderConfirmation({ db, orderId: body.requestId, sendMail, env }).catch(() => console.error("Stale PayOS link fallback mail did not finish"));
            if (schedule) schedule(mail); else await mail;
          }
        }
        return res.status(200).json({ mailStatus:d.confirmationMail?.state || null, paymentLinkState: d.paymentLinkState || null, paymentReview: paymentReview(d), ...(d.status !== "cancelled" && d.paymentStatus === "unpaid" && !paymentReview(d) && d.payos?.qrCode ? {payos:{orderCode:d.payos.orderCode, qrCode:d.payos.qrCode, checkoutUrl:d.payos.checkoutUrl, bin:d.payos.bin, accountNumber:d.payos.accountNumber,accountName:d.payos.accountName,amount:d.payos.amount,description:d.payos.description}} : {}), paymentStatus: d.paymentStatus || "unpaid", status: d.status || "new", paidAt: millis(d.paidAt) || null });
      }
      const promo = body.promotionCode ? promotionCode(body.promotionCode) : "";
      // Nguồn khách (UTM/trang giới thiệu) chỉ dùng cho báo cáo; làm sạch, không ảnh hưởng tính tiền.
      const sourceText = (value, limit) => String(value || "").toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, limit);
      const orderSource = body.source && typeof body.source === "object" && sourceText(body.source.name, 40)
        ? { name: sourceText(body.source.name, 40), medium: sourceText(body.source.medium, 40), campaign: sourceText(body.source.campaign, 80) }
        : null;
      const customer = Object.fromEntries(["name", "phone", "email", "address", "note"].map((key) => [key, typeof body[key] === "string" ? body[key].trim() : ""]));
      const delivery = await resolveDeliveryAddress(body);
      if (delivery) Object.assign(customer, delivery);
      customer.email = customer.email.toLowerCase();
      customer.phone = customer.phone.replace(/[\s().-]/g, "");
      // Gói quà và thiệp lời nhắn (miễn phí, không ảnh hưởng tiền đơn).
      const giftMessage = typeof body.gift?.message === "string" ? [...body.gift.message].filter((ch) => ch === "\n" || ch.charCodeAt(0) >= 32).join("").trim() : "";
      if (giftMessage.length > 200) return res.status(400).json({ message: "Lời nhắn trên thiệp tối đa 200 ký tự." });
      const gift = body.gift && typeof body.gift === "object" && (body.gift.wrap === true || giftMessage) ? { wrap: body.gift.wrap === true, message: giftMessage } : null;
      const isMulti = Array.isArray(body.items);
      const rawItems = isMulti
        ? body.items
        : [{ productId: body.productId, quantity: body.quantity, variantId: body.variantId, expectedVariantLabel: body.expectedVariantLabel, expectedPriceText: body.expectedPriceText }];
      if (!uuid(body.requestId) || !rawItems.length || rawItems.length > 50 || customer.name.length < 2 || customer.name.length > 100 || !validOrderPhone(customer.phone) || !validOrderEmail(customer.email) || customer.address.length < 10 || customer.address.length > 500 || customer.note.length > 1000 || body.consent !== true || !Object.hasOwn(PAYMENT_LABELS, body.paymentMethod)) {
        return res.status(400).json({ message: "Kiểm tra họ tên, số điện thoại, email, địa chỉ, số lượng và xác nhận đồng ý." });
      }
      for (const item of rawItems) {
        if (!item || typeof item.productId !== "string" || !/^[a-zA-Z0-9_-]{1,150}$/.test(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_ORDER_QUANTITY) {
          return res.status(400).json({ message: "Kiểm tra họ tên, số điện thoại, email, địa chỉ, số lượng và xác nhận đồng ý." });
        }
        if (item.variantId !== undefined && (typeof item.variantId !== "string" || (item.variantId && !/^[a-zA-Z0-9_-]{1,100}$/.test(item.variantId)))) {
          return res.status(400).json({ message: "Chọn dung tích hợp lệ." });
        }
      }
      const digest = isMulti
        ? hash(JSON.stringify({ items: rawItems.map((item) => ({ productId: item.productId, quantity: item.quantity, ...(item.variantId ? { variantId: item.variantId } : {}) })), paymentMethod: body.paymentMethod, customer, ...(promo ? {promo, expectedDiscount:body.expectedDiscount} : {}) }))
        : hash(JSON.stringify({ ...(body.variantId ? { variantId: body.variantId } : {}), productId: body.productId, quantity: body.quantity, paymentMethod: body.paymentMethod, customer, ...(promo ? {promo, expectedDiscount:body.expectedDiscount} : {}) }));
      const db = await getDb();
      const order = db.collection("orders").doc(body.requestId);
      const salt = rateLimitSalt(env);
      const clockMs = now();
      const limitRules = salt ? [
        { scope: "orders", cost: 1, budget: 8, now: clockMs, salt },
        { scope: "orders-email", cost: 1, budget: 5, windowMs: 86400000, now: clockMs, salt, key: customer.email },
      ] : [];
      const limitRefs = limitRules.map((rule) => rateLimitDocRef(db, req, rule));
      const createdAt = new Date(clockMs);
      const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(createdAt).map(({ type, value }) => [type, value]));
      const orderDate = `${parts.year}-${parts.month}-${parts.day}`;
      const codePool = db.collection("orderCodePools").doc(body.paymentMethod === "cod" ? "C" : "B");
      const uniqueProductIds = [...new Set(rawItems.map((item) => item.productId))];
      const uniqueVariantStockKeys = [...new Set(rawItems.filter((item) => item.variantId).map((item) => inventoryDocId(item.productId, item.variantId)))];
      const txOutcome = await db.runTransaction(async (tx) => {
        const productRefs = uniqueProductIds.map((pid) => db.collection("products").doc(pid));
        const stockRefs = uniqueProductIds.map((pid) => db.collection("inventory").doc(pid));
        const variantStockRefs = uniqueVariantStockKeys.map((key) => db.collection("inventory").doc(key));
        const draftRef = db.collection("checkoutDrafts").doc(body.requestId);
        const snaps = await tx.getAll(order, db.collection("settings").doc("home"), codePool, ...productRefs, ...stockRefs, ...variantStockRefs, ...limitRefs, draftRef);
        const draftSnap = snaps.at(-1);
        const [existing, settings, pool] = snaps;
        const productOffset = 3;
        const stockOffset = productOffset + uniqueProductIds.length;
        const variantOffset = stockOffset + uniqueProductIds.length;
        const limitOffset = variantOffset + uniqueVariantStockKeys.length;
        const productSnaps = new Map(uniqueProductIds.map((pid, idx) => [pid, snaps[productOffset + idx]]));
        const stockSnaps = new Map(uniqueProductIds.map((pid, idx) => [pid, snaps[stockOffset + idx]]));
        const variantStockSnaps = new Map(uniqueVariantStockKeys.map((key, idx) => [key, snaps[variantOffset + idx]]));
        if (existing.exists) {
          if (existing.data().requestHash !== digest) throw Object.assign(new Error("Đơn này đã được tiếp nhận. Vui lòng liên hệ ORORA nếu muốn thay đổi thông tin."), { status: 409 });
          if ((existing.data().marketingConsent===true)!==(body.marketingConsent===true)) {
            const prior=existing.data().marketingConsent ? "có chọn nhận tin" : "không chọn nhận tin";
            throw Object.assign(new Error(`Đơn ${existing.data().code} đã được tiếp nhận với lựa chọn “${prior}”. Bạn có thể tra cứu đơn hoặc hủy nhận tin qua liên kết trong email.`),{status:409});
          }
          return { record: existing.data(), created: false, rateLimited: 0 };
        }
        const limitWrites = [];
        for (let i = 0; i < limitRules.length; i += 1) {
          const check = evaluateRateLimit(snaps[limitOffset + i]?.data(), limitRules[i]);
          if (check.wait) return { record: null, created: false, rateLimited: check.wait };
          limitWrites.push([limitRefs[i], check.write]);
        }
        const resolvedItems = [];
        const qtyByStockTarget = new Map();
        for (const item of rawItems) {
          const product = productSnaps.get(item.productId);
          if (!product?.exists || product.data().active === false) throw Object.assign(new Error("Sản phẩm hiện không nhận đặt hàng."), { status: 404 });
        }
        if (settings.data()?.shopLinks?.checkoutEnabled !== true) throw Object.assign(new Error("Website đang tạm ngừng nhận đơn mới."), { status: 409 });
        if (!availablePaymentMethods(settings.data() || {}).includes(body.paymentMethod)) throw Object.assign(new Error("Phương thức thanh toán đã thay đổi. Hãy tải lại trang và chọn lại."), { status: 400 });
        for (const item of rawItems) {
          const product = productSnaps.get(item.productId);
          const data = product.data();
          if (data.volumeOptions !== undefined && validateVolumeOptions(data.volumeOptions)) throw Object.assign(new Error("Dung tích sản phẩm chưa được cấu hình hợp lệ. Vui lòng liên hệ ORORA."), { status: 409 });
          const options = productVolumeOptions(data);
          const variant = selectedVolumeOption(options, item.variantId);
          if ((item.variantId && variant?.id !== item.variantId) || (options.length && !variant)) throw Object.assign(new Error("Chọn dung tích hợp lệ trước khi đặt hàng."), { status: 400 });
          if (item.expectedVariantLabel !== undefined && item.expectedVariantLabel !== (variant?.label || "")) throw Object.assign(new Error("Dung tích vừa thay đổi. Hãy tải lại trang và chọn lại."), { status: 409 });
          const priceText = volumePriceText(data, variant);
          const unitPrice = parseVndPrice(priceText);
          if (item.expectedPriceText !== undefined && !sameVndPrice(item.expectedPriceText, priceText)) throw Object.assign(new Error("Giá sản phẩm vừa thay đổi. Hãy tải lại trang để xem giá mới trước khi đặt."), { status: 409 });
          resolvedItems.push({
            id: product.id,
            name: String(data.name || ""),
            image: String(data.image || ""),
            priceText,
            unitPrice,
            quantity: item.quantity,
            ...(variant ? { variantId: variant.id, variantLabel: variant.label } : {}),
          });
          const vId = variant?.id || "";
          const vKey = vId ? inventoryDocId(product.id, vId) : product.id;
          const vSnap = vId ? variantStockSnaps.get(vKey) : null;
          const hasVariantStock = Boolean(vId && vSnap?.exists && Number.isSafeInteger(vSnap.data()?.quantity) && vSnap.data().quantity >= 0);
          const targetKey = hasVariantStock ? vKey : product.id;
          const prev = qtyByStockTarget.get(targetKey);
          qtyByStockTarget.set(targetKey, {
            productId: product.id,
            variantId: hasVariantStock ? vId : "",
            quantity: (prev?.quantity || 0) + item.quantity,
            variantSnap: hasVariantStock ? vSnap : null,
          });
        }
        const subtotal = resolvedItems.some((item) => item.unitPrice === null)
          ? null
          : resolvedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
        const shipping = shippingFeeFor(settings.data()?.shippingSettings, delivery?.provinceCode, delivery?.wardCode,subtotal);
        if (settings.data()?.shippingSettings?.enabled === true && shipping.fee === null) throw Object.assign(new Error(shipping.reason), { status: 400 });
        if (body.expectedShippingFee !== undefined && body.expectedShippingFee !== shipping.fee) throw Object.assign(new Error("Phí giao hàng vừa thay đổi. Hãy tải lại trang để kiểm tra tổng tiền trước khi đặt."), { status: 409 });
        let discount = 0;
        let promotionGeneration, promoRef, promoUsed, customerUseRef, customerUses, legacyUseRef;
        if (promo) {
          promoRef = db.collection("promotions").doc(promo);
          const rule = (await tx.get(promoRef)).data();
          discount = promotionDiscount(rule,subtotal,now());
          promotionGeneration = rule.generation || null;
          if (discount !== body.expectedDiscount) throw Object.assign(new Error("Ưu đãi đã thay đổi. Vui lòng áp dụng lại mã."),{status:409});
          const mailbox = customer.email.replace(/^([^@]+)@(gmail\.com|googlemail\.com)$/, (_, local) =>
            local.split("+")[0].replaceAll(".", "") + "@gmail.com");
          const redemptions = promoRef.collection("redemptions");
          customerUseRef = redemptions.doc(hash(mailbox));
          customerUses = ((await tx.get(customerUseRef)).data()?.used || 0) + 1;
          if (mailbox !== customer.email) {
            const oldRef = redemptions.doc(hash(customer.email));
            const oldUses = (await tx.get(oldRef)).data()?.used || 0;
            if (oldUses) {
              customerUses += oldUses;
              legacyUseRef = oldRef;
            }
          }
          if (rule.perEmail && customerUses > rule.perEmail) throw Object.assign(new Error("Email này đã dùng hết lượt ưu đãi."),{status:400});
          promoUsed = (rule.used || 0) + 1;
        }
        const totalQuantity = resolvedItems.reduce((sum, item) => sum + item.quantity, 0);
        const totalAmount = subtotal === null || shipping.fee === null ? null : subtotal - discount + shipping.fee;
        const allocated = allocateOrderCode(pool.data(), body.paymentMethod, chooseCodeIndex);
        const first = resolvedItems[0];
        const summaryProduct = resolvedItems.length === 1
          ? { id: first.id, name: first.name, image: first.image, priceText: first.priceText, unitPrice: first.unitPrice, ...(first.variantId ? { variantId: first.variantId, variantLabel: first.variantLabel } : {}) }
          : { id: first.id, name: `${first.name} (+${resolvedItems.length - 1} sản phẩm khác)`, image: first.image, priceText: subtotal === null ? "" : String(subtotal), unitPrice: null };
        const deferBankMail = body.paymentMethod === "bank_transfer" && Number.isSafeInteger(totalAmount) && totalAmount > 0 && payosConfigured(env);
        const record = {
          ...(deferBankMail ? {payos:{orderCode:allocatePayosOrderCode(allocated.code)}, paymentLinkState:"pending"} : {}),
          code: allocated.code,
          ...(body.paymentMethod === "cod" || totalAmount === 0 ? { slipReadyAt: createdAt } : {}),
          orderDate,
          customer,
          quantity: totalQuantity,
          product: summaryProduct,
          ...(resolvedItems.length > 1 ? { items: resolvedItems } : {}),
          subtotal, totalAmount, ...(promo ? {promotionCode:promo,promotionGeneration,discount} : {}),
          paymentMethod: body.paymentMethod,
          confirmationMail: { state: deferBankMail ? "awaiting_payment" : "pending", updatedAt: createdAt },
          ...(deferBankMail ? { paymentReminderDueAt: new Date(clockMs + 5 * 60 * 1000), unpaidAutoCancel: true } : {}),
          paymentStatus: totalAmount === 0 ? "not_required" : "unpaid", shippingFee: shipping.fee, status: "new", channel: "website", createdAt, requestHash: digest,
          ...(orderSource ? { source: orderSource } : {}),
        };
        const reservationPlans = [];
        for (const entry of qtyByStockTarget.values()) {
          reservationPlans.push(await prepareOrderInventoryReservation(tx, db, entry.productId, entry.quantity, stockSnaps.get(entry.productId), entry.variantId, entry.variantSnap));
        }
        if (gift) record.gift = gift;
        if (body.marketingConsent === true) {
          const ref = db.collection("newsletterSubscribers").doc(hash(customer.email));
          const previous = await tx.get(ref);
          record.marketingConsent = true;
          if (!previous.exists) tx.set(ref,{email:customer.email,status:"active",source:"checkout",consentVersion:"checkout-marketing-v1",consentAt:createdAt,createdAt,updatedAt:createdAt});
        }
        const reservedTargets = {};
        for (const plan of reservationPlans) {
          if (plan.targetKey && plan.reservedQty > 0) reservedTargets[plan.targetKey] = (reservedTargets[plan.targetKey] || 0) + plan.reservedQty;
          tx.set(plan.ref, plan.data, { merge: true });
        }
        if (Object.keys(reservedTargets).length) record.reservedTargets = reservedTargets;
        for (const [ref, write] of limitWrites) tx.set(ref, write);
        if (promoRef) {
          tx.set(promoRef,{used:promoUsed},{merge:true});
          tx.set(customerUseRef,{used:customerUses});
          if (legacyUseRef) tx.set(legacyUseRef, { used: 0 });
        }
        setupTransferRequest(tx, db, order, record, settings.data()?.productDetailStyles?.purchaseOptions, env);
        if (draftSnap?.exists) tx.set(draftRef, { convertedAt: createdAt, convertedOrder: allocated.code }, { merge: true });
        tx.set(order, record); tx.set(codePool, { ...allocated.pool, updatedAt: createdAt });
        return { record, created: true, rateLimited: 0 };
      });
      if (txOutcome.rateLimited) {
        res.setHeader("Retry-After", String(txOutcome.rateLimited));
        return res.status(429).json({ message: "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút hoặc liên hệ ORORA." });
      }
      const { record: result, created } = txOutcome;
      if (!created) return res.status(201).json(orderCreatedPayload(result, result.confirmationMail?.state || "pending"));
      // PayOS lỗi: chuyển đơn sang VietQR tĩnh và gửi thư xác nhận đang chờ.
      const fallBackToStaticQr = async (err) => {
        result.paymentLinkState="manual";
        await db.runTransaction(async tx=>{
          const latest=(await tx.get(order)).data();
          if(latest?.paymentLinkState==="pending")tx.set(order,{paymentLinkState:"manual",unpaidAutoCancel:false},{merge:true});
        });
        console.error("PayOS payment link creation failed; falling back to static VietQR:", err?.message || err);
        if (result.confirmationMail?.state === "awaiting_payment" && sendMail) {
          try {
            const outcome = await sendOrderConfirmation({ db, orderId: body.requestId, sendMail, env });
            if (outcome?.state) result.confirmationMail = { ...(result.confirmationMail || {}), state: outcome.state };
          } catch {
            console.error("PayOS fallback confirmation mail did not finish");
          }
        }
      };
      const prepareLink = async () => {
        if (!(result.paymentMethod === "bank_transfer" && Number.isSafeInteger(result.totalAmount) && result.totalAmount > 0 && payosConfigured(env))) return;
        try {
          const siteOrigin = new URL(env.NEWSLETTER_SITE_ORIGIN || "https://ororavn.com").origin;
          const payosItems = Array.isArray(result.items) && result.items.length
            ? result.items.map((item) => ({ name: item.variantLabel ? `${item.name} (${item.variantLabel})` : item.name, quantity: item.quantity, price: item.unitPrice ?? result.totalAmount }))
            : [{ name: result.product.variantLabel ? `${result.product.name} (${result.product.variantLabel})` : result.product.name, quantity: result.quantity, price: result.product.unitPrice ?? result.totalAmount }];
          const payosData = await createPayosPaymentLink({
            orderCode: result.payos.orderCode,
            displayCode: result.code,
            templateCompatibleNote: Boolean(result.transferNote),
            amount: result.totalAmount,
            buyerName: result.customer?.name || "",
            buyerEmail: result.customer?.email || "",
            buyerPhone: result.customer?.phone || "",
            buyerAddress: result.customer?.address || "",
            items: payosItems,
            siteOrigin,
            env,
            fetchImpl,
          });
          if (!payosData) return;
          result.payos = payosData;
          result.paymentLinkState="ready";
          // Chỉ chuyển "pending" → "ready". Nếu khách đã được chuyển sang VietQR tĩnh ("manual") thì giữ nguyên
          // để màn hình và email không mâu thuẫn nhau.
          const outcome = await db.runTransaction(async tx=>{
            const latest=(await tx.get(order)).data();
            if(latest?.status==="cancelled"||latest?.paymentStatus!=="unpaid"||latest?.paymentLinkState!=="pending")return {applied:false,latest};
            tx.set(order,{payos:payosData,paymentLinkState:"ready"},{merge:true});
            return {applied:true};
          });
          if(!outcome.applied){result.paymentLinkState=outcome.latest?.paymentLinkState||"manual";result.payos=outcome.latest?.payos||{orderCode:payosData.orderCode};}
        } catch (err) {
          await fallBackToStaticQr(err);
        }
      };
      const preparePayment = async () => {
        await prepareLink();
        if (result.transferNote) {
          try { await dispatchZalo({ db, env, fetchImpl, transferOrderId: body.requestId }); }
          catch { console.error("Zalo transfer request processing did not finish"); }
        }
      };
      if(schedule) schedule(preparePayment()); else await preparePayment();
      let mailStatus = result.confirmationMail?.state || "pending";
      const awaitingPayment = mailStatus === "awaiting_payment";
      const completeMail = async () => {
        if (awaitingPayment) return;
        try { const outcome = await sendOrderConfirmation({ db, orderId: body.requestId, sendMail, env }); mailStatus = outcome.state || mailStatus; }
        catch { console.error("Order accepted; confirmation mail processing did not finish"); }
      };
      const task = Promise.all([completeMail(), notifyStore?.(order, { code: result.code, order: result })]);
      if (schedule) {
        try { schedule(task); } catch { await task; }
      } else await task;
      return res.status(201).json(orderCreatedPayload(result, mailStatus));
    } catch (error) {
      return res.status(error.status || 503).json({ message: error.status ? error.message : "Chưa xác nhận được đơn. Vui lòng thử gửi lại hoặc liên hệ ORORA." });
    }
  };
}
