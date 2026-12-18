// API quản trị đơn: danh sách, đổi trạng thái, hoàn tiền, gửi thư, đồng bộ trạng thái thư.
import { randomUUID } from "node:crypto";
import { noPaymentDue, requiresPrepayment } from "../src/lib/payment-display.js";
import { claimPackingSlips, confirmPackingSlips } from "./order-print.js";
import { templateIdentity } from "./template-snapshot.js";
import { promotionCode, promotionRule } from "./promotions.js";
import { checkReview, reviewPage, reviewCollection } from "./mail-review.js";
import { recordOrderActivity } from "./order-activity.js";
import { syncOutlookStatus, syncOutlookBatch, OUTLOOK_ERROR_MESSAGES } from "./outlook-status.js";
import { effectiveMailState } from "../src/lib/mail-state.js";
import { mailActor, resolveMailActors } from "./mail-actor.js";
import { deliverStatusMail, sendOrderConfirmation, sendPaymentConfirmedMail, validOrderEmail } from "./order-mail.js";
import { REVIEW_STATUSES } from "./reviews.js";
import { HOUR } from "./cart-reminders.js";
import { requireAdmin, resolveAdminPermissions } from "./admin-auth.js";
import { REFUND_METHODS } from "../src/lib/order-summary.js";
import { normalizeTrackingPhone } from "../src/lib/order-tracking.js";
import { confirmPayosWebhook } from "./payos.js";
import { NEXT_ORDER_STATUSES, ORDER_STATUSES } from "../src/lib/order-flow.js";
import { isUuid as uuid, millis } from "./values.js";
import { foldText as fold } from "../src/lib/text-fold.js";
import { applyOrderTransition, readBody } from "./order-shared.js";

export function createAdminOrdersHandler({ getDb, verifyToken, sendMail, lookupUser, checkOutlook, env = process.env, clock = () => Date.now(), fetchImpl }) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!["GET", "POST"].includes(req.method)) { res.setHeader("Allow", "GET, POST"); return res.status(405).json({ message: "Phương thức không được hỗ trợ." }); }
    if (req.method === "GET" && req.query?.whoami === "1") {
      try {
        const { user: who, permissions } = await resolveAdminPermissions(req, { verifyToken, getDb, env });
        return res.status(200).json({ ok: true, uid: who.uid, email: who.email || "", permissions });
      } catch (error) {
        return res.status(error.status || 403).json({ message: error.message });
      }
    }
    let user;
    try {
      user = await requireAdmin(req, { verifyToken, getDb, env, primaryEnvKey: "ORDER_ADMIN_UIDS", deniedMessage: "Tài khoản này chưa được cấp quyền quản lý đơn hàng." });
    } catch (error) {
      return res.status(error.status || 403).json({ message: error.message });
    }
    try {
      const db = await getDb();
      const orders = db.collection("orders");
      if (req.method === "GET" && req.query?.promotions === "1") {
        const list = await db.collection("promotions").get();
        return res.status(200).json({promotions:list.docs.map(doc=>({code:doc.id,...doc.data()}))});
      }
      if (req.method === "GET" && req.query?.promotionUsage) {
        const code = promotionCode(req.query.promotionUsage);
        const snap = await orders.where("promotionCode", "==", code).get();
        const generation = (await db.collection("promotions").doc(code).get()).data()?.generation || null;
        const usedOrders = snap.docs
          .filter(doc => (doc.data().promotionGeneration || null) === generation)
          .map((doc) => {
            const d = doc.data();
            return {
              id: doc.id,
              code: d.code || "",
              customerName: d.customer?.name || "",
              customerPhone: d.customer?.phone || "",
              customerEmail: d.customer?.email || "",
              discount: Number(d.discount) || 0,
              subtotal: d.subtotal ?? null,
              totalAmount: d.totalAmount ?? null,
              status: d.status || "new",
              paymentStatus: d.paymentStatus || "unpaid",
              createdAt: millis(d.createdAt),
            };
          })
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        const totalDiscount = usedOrders.reduce((sum, item) => sum + item.discount, 0);
        return res.status(200).json({ code, orders: usedOrders, totalDiscount });
      }
      if (req.method === "GET" && req.query?.cartReminderStats === "1") {
        const since = new Date(clock() - 30 * 24 * HOUR);
        const snap = await db.collection("checkoutDrafts").where("updatedAt", ">=", since).limit(1000).get();
        let sent = 0, recovered = 0, converted = 0;
        for (const doc of snap.docs) {
          const d = doc.data();
          if (d.reminder?.sentAt) sent += 1;
          if (d.convertedAt) converted += 1;
          if (d.reminder?.sentAt && d.convertedAt && millis(d.convertedAt) >= millis(d.reminder.sentAt)) recovered += 1;
        }
        return res.status(200).json({ drafts: snap.docs.filter(doc=>!doc.data().cleared).length, sent, recovered, converted });
      }
      if (req.method === "GET" && req.query?.reviewPendingCount === "1") {
        const snapshot = await db.collection("productReviews").where("status", "==", "pending").count().get();
        return res.status(200).json({ count: snapshot.data().count });
      }
      if (req.method === "GET" && typeof req.query?.reviews === "string") {
        const status = REVIEW_STATUSES.includes(req.query.reviews) ? req.query.reviews : "pending";
        const snap = await db.collection("productReviews").where("status", "==", status).limit(200).get();
        const reviews = snap.docs.map((doc) => { const d = doc.data(); return { id: doc.id, ...d, createdAt: millis(d.createdAt), updatedAt: millis(d.updatedAt), approvedAt: millis(d.approvedAt), moderatedAt: millis(d.moderatedAt) }; })
          .sort((a, b) => b.createdAt - a.createdAt);
        const pendingCount = status === "pending" ? reviews.length : (await db.collection("productReviews").where("status", "==", "pending").count().get()).data().count;
        return res.status(200).json({ reviews, pendingCount });
      }
      if (req.method === "GET" && req.query?.mailReviewCount === "1") {
        const snapshot = await db.collection(reviewCollection("orders")).where("issueAt", ">", 0).count().get();
        return res.status(200).json({count:snapshot.data().count});
      }
      if (req.method === "GET" && req.query?.mailReview === "1") return res.status(200).json(await reviewPage(db.collection(reviewCollection("orders")), req.query));
      if (req.method === "GET" && req.query?.summary === "1") {
        const statuses = ["new", "confirmed", "shipping", "completed", "cancelled"];
        const [statusCounts, latest] = await Promise.all([
          Promise.all(statuses.map((status) => orders.where("status", "==", status).count().get())),
          orders.orderBy("createdAt", "desc").limit(1).get(),
        ]);
        const counts = Object.fromEntries(statuses.map((status, index) => [status, statusCounts[index].data().count]));
        counts.all = statuses.reduce((sum, status) => sum + counts[status], 0);
        const doc = latest.docs[0];
        return res.status(200).json({ pendingCount: counts.new, counts, latestOrder: doc ? { id: doc.id, code: doc.data().code || "", status: doc.data().status, createdAt: millis(doc.data().createdAt) } : null, checkedAt: clock() });
      }
      if (req.method === "GET" && req.query?.id) {
        if (!uuid(req.query.id) || (req.query.activityCursor && !uuid(req.query.activityCursor))) return res.status(400).json({ message: "Đơn hàng hoặc trang nhật ký không hợp lệ." });
        const ref = orders.doc(req.query.id);
        let activityQuery = ref.collection("activityEvents").orderBy("createdAt", "desc").limit(30);
        if (req.query.activityCursor) {
          const last = await ref.collection("activityEvents").doc(req.query.activityCursor).get();
          if (!last.exists) return res.status(400).json({ message: "Không tìm thấy mốc nhật ký. Hãy tải lại chi tiết đơn." });
          activityQuery = activityQuery.startAfter(last);
        }
        const [order, activityPage, history] = await Promise.all([
          ref.get(), activityQuery.get(), req.query.activityCursor ? Promise.resolve(null) : ref.collection("mailEvents").orderBy("createdAt", "desc").limit(50).get(),
        ]);
        if (!order.exists) return res.status(404).json({ message: "Không tìm thấy đơn hàng." });
        const activity = { activities: activityPage.docs.map((doc) => ({ id: doc.id, ...doc.data(), createdAt: millis(doc.data().createdAt) })), nextActivityCursor: activityPage.docs.length === 30 ? activityPage.docs.at(-1).id : null };
        if (req.query.activityCursor) return res.status(200).json(activity);
        const data = { ...order.data() }; delete data.requestHash;
        if (data.slipDispatchedAt) data.slipDispatchedAt = millis(data.slipDispatchedAt);
        return res.status(200).json({ order: { id: order.id, ...data, ...(Array.isArray(data.refunds) ? { refunds: data.refunds.map((item) => ({ ...item, at: millis(item.at) })) } : {}), ...(data.payos?.exception ? { payos: { ...data.payos, exception: { ...data.payos.exception, at: millis(data.payos.exception.at) } } } : {}), createdAt: millis(data.createdAt), updatedAt: millis(data.updatedAt) }, mails: await resolveMailActors(history.docs.map((doc) => ({ id: doc.id, ...doc.data(), createdAt: millis(doc.data().createdAt), updatedAt: millis(doc.data().updatedAt) })), lookupUser), ...activity });
      }
      if (req.method === "GET") {
        const historyOnly = req.query?.mailHistory === "1";
        const bounceOnly = req.query?.mailBounceSummary === "1";
        const rawQuery = typeof req.query?.q === "string" ? req.query.q.trim() : "";
        const rawStatus = typeof req.query?.status === "string" ? req.query.status.trim() : "";
        const formatOrderDoc = (doc) => {
          const { requestHash: _private, ...data } = doc.data();
          void _private;
          return { id: doc.id, ...data, ...(Array.isArray(data.refunds) ? { refunds: data.refunds.map((item) => ({ ...item, at: millis(item.at) })) } : {}), ...(data.payos?.exception ? { payos: { ...data.payos, exception: { ...data.payos.exception, at: millis(data.payos.exception.at) } } } : {}), createdAt: millis(data.createdAt), updatedAt: millis(data.updatedAt) };
        };
        if (!historyOnly && !bounceOnly && rawQuery) {
          const lookups = [];
          if (!req.query.cursor) {
            const upper = rawQuery.toUpperCase();
            if (/^[A-Z0-9_-]{3,40}$/i.test(upper)) {
              lookups.push(orders.where("code", "==", upper).limit(25).get());
            }
            if (rawQuery.includes("@")) {
              lookups.push(orders.where("customer.email", "==", rawQuery.toLowerCase()).limit(50).get());
            }
            const normalizedPhone = normalizeTrackingPhone(rawQuery);
            if (normalizedPhone) {
              const variants = [normalizedPhone, `+${normalizedPhone}`];
              if (normalizedPhone.startsWith("0") && [10, 11].includes(normalizedPhone.length)) {
                variants.push(`84${normalizedPhone.slice(1)}`, `+84${normalizedPhone.slice(1)}`);
              }
              lookups.push(orders.where("customer.phone", "in", [...new Set(variants)]).limit(50).get());
            }
            if (uuid(rawQuery)) {
              lookups.push(orders.doc(rawQuery).get().then((snap) => ({ docs: snap.exists ? [snap] : [] })));
            }
          }
          const snaps = lookups.length ? await Promise.all(lookups) : [];
          let searchCursor = null;
          let scanned = 0;
          const found = new Map();
          for (const snap of snaps) {
            for (const doc of snap.docs || []) found.set(doc.id, formatOrderDoc(doc));
          }
          if (!found.size) {
            const needle = fold(rawQuery);
            let searchQuery = orders.orderBy("createdAt", "desc");
            if (req.query.cursor) {
              if (!uuid(req.query.cursor)) return res.status(400).json({ message: "Trang không hợp lệ." });
              const last = await orders.doc(req.query.cursor).get();
              if (!last.exists) return res.status(400).json({ message: "Hãy tìm lại từ đầu danh sách." });
              searchQuery = searchQuery.startAfter(last);
            }
            const recent = await searchQuery.limit(201).get();
            const batch = recent.docs.slice(0, 200);
            scanned = batch.length;
            if (recent.docs.length > scanned) searchCursor = batch.at(-1).id;
            for (const doc of batch) {
              const formatted = formatOrderDoc(doc);
              const haystack = [
                formatted.code,
                formatted.customer?.name,
                formatted.customer?.phone,
                formatted.customer?.email,
                formatted.product?.name,
                ...(Array.isArray(formatted.items) ? formatted.items.map((item) => item?.name) : []),
              ].map(fold).join(" ");
              if (haystack.includes(needle)) found.set(doc.id, formatted);
            }
          }
          const list = [...found.values()].sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
          return res.status(200).json({ orders: list, nextCursor: searchCursor, scanned, serverSearch: true });
        }
        const pageSize = historyOnly || bounceOnly ? 20 : 50;
        const customerEmail = req.query?.customerEmail;
        if (customerEmail && (typeof customerEmail !== "string" || !validOrderEmail(customerEmail))) return res.status(400).json({message:"Email chưa hợp lệ."});
        let query = customerEmail ? orders.where("customer.email", "==", customerEmail.toLowerCase()).limit(pageSize) : orders.orderBy("createdAt", "desc").limit(pageSize);
        const filterStatus = !historyOnly && !bounceOnly && ORDER_STATUSES.includes(rawStatus);
        if (filterStatus) query=orders.where("status","==",rawStatus).orderBy("createdAt","desc").limit(pageSize);
        if(req.query?.paymentExceptions==="1") query=orders.orderBy("payos.exception.at","desc").limit(pageSize);
        let last;
        if (req.query?.cursor) {
          if (!uuid(req.query.cursor)) return res.status(400).json({ message: "Trang không hợp lệ." });
          last = await orders.doc(req.query.cursor).get();
          if (last.exists) query = query.startAfter(last);
          else return res.status(400).json({ message: "Không tìm thấy mốc phân trang. Hãy tải lại danh sách." });
        }
        let page;
        try {
          page = await query.get();
        } catch (error) {
          const missingIndex = [9, "failed-precondition"].includes(error.code) && /index/i.test(error.message);
          if (!filterStatus || !missingIndex) throw error;
          let recent = orders.orderBy("createdAt", "desc").limit(pageSize);
          if (last) recent = recent.startAfter(last);
          const scanned = await recent.get();
          return res.status(200).json({
            orders: scanned.docs.filter(doc => doc.data().status === rawStatus).map(formatOrderDoc),
            nextCursor: scanned.docs.length === pageSize ? scanned.docs.at(-1).id : null,
          });
        }
        if (bounceOnly) {
          const bounced = await Promise.all(page.docs.map(async order => {
            const history = await orders.doc(order.id).collection("mailEvents")
              .where("outlook.state", "==", "bounced").limit(1).select().get();
            return history.docs.length ? { orderId: order.id, orderCode: order.data().code } : null;
          }));
          return res.status(200).json({ bounced: bounced.filter(Boolean), scannedOrders: page.docs.length });
        }
        if (historyOnly) {
          const histories = await Promise.all(page.docs.map(async (order) => {
            const history = await orders.doc(order.id).collection("mailEvents").orderBy("createdAt", "desc").limit(50).get();
            return history.docs.map((event) => ({ id: `${order.id}/${event.id}`, orderId: order.id, orderCode: order.data().code, customerName: order.data().customer?.name || "", ...templateIdentity(event.data()), actor: event.data().actor || "", actorName: event.data().actorName || "", actorEmail: event.data().actorEmail || "", ...(typeof event.data().templateSubject === "string" && typeof event.data().templateText === "string" ? { templateSubject: event.data().templateSubject, templateText: event.data().templateText } : {}), subject: event.data().subject || "", text: event.data().text || "", recipient: event.data().recipient || "", outlook: event.data().outlook || null, state: event.data().state || "unknown", manual: event.data().manual === true, errorCode: event.data().errorCode || "", errorMessage: event.data().errorMessage || "", createdAt: millis(event.data().createdAt), updatedAt: millis(event.data().updatedAt) }));
          }));
          return res.status(200).json({ mails: await resolveMailActors(histories.flat(), lookupUser), scannedOrders: page.docs.length, nextCursor: page.docs.length === pageSize ? page.docs.at(-1).id : null });
        }
        return res.status(200).json({ orders: page.docs.map(formatOrderDoc), nextCursor: page.docs.length === 50 ? page.docs.at(-1).id : null });
      }
      const body = readBody(req, env, 40000);
      if (body.action === "startSlipPrinting") return res.status(200).json({ since: clock() });
      if (body.action === "confirmPackingSlips") {
        return res.status(200).json(await confirmPackingSlips(db, body.claimId, body.ids, user.uid, clock()));
      }
      if (body.action === "claimPackingSlips") {
        return res.status(200).json(await claimPackingSlips(db, body.since, user.uid, clock(), body.claimId));
      }
      if (body.action === "confirmPayosWebhook") {
        const siteOrigin = new URL(env.NEWSLETTER_SITE_ORIGIN || "https://ororavn.com").origin;
        const webhookUrl = `${siteOrigin}/api/payos-webhook`;
        await confirmPayosWebhook({ webhookUrl, env, fetchImpl });
        return res.status(200).json({ ok: true, webhookUrl, message: `Đã đăng ký Webhook PayOS thành công (${webhookUrl}).` });
      }
      if (body.action === "savePromotion") {
        const ref = db.collection("promotions").doc(promotionCode(body.code));
        const rule = promotionRule(body);
        await db.runTransaction(async tx => {
          const existing = await tx.get(ref);
          if (existing.exists && !body.edit) throw Object.assign(new Error("Mã đã tồn tại. Chọn mã trong danh sách để sửa."),{status:409});
          tx.set(ref,existing.exists ? rule : { ...rule, generation: randomUUID() },{merge:true});
        });
        return res.status(200).json({ok:true});
      }
      if (body.action === "deletePromotion") {
        const code = promotionCode(body.code);
        const ref = db.collection("promotions").doc(code);
        const existing = await ref.get();
        if (!existing.exists) return res.status(404).json({ message: "Không tìm thấy mã quà này." });
        const redemptions = await ref.collection("redemptions").get();
        for (let i = 0; i < redemptions.docs.length; i += 400) {
          await Promise.all(redemptions.docs.slice(i, i + 400).map((doc) => doc.ref.delete()));
        }
        await ref.delete();
        return res.status(200).json({ ok: true, message: `Đã xóa mã quà ${code}.` });
      }
      if (body.action === "checkReview") return res.status(200).json(await checkReview(db, "orders", body.ids, checkOutlook));
      if (body.action === "checkOrderOutlook") {
        if (!uuid(body.id) || !/^(confirmation-auto|payment-reminder|status-shipping|status-completed|status-cancelled|manual-[a-f0-9-]{36}|refund-[a-f0-9-]{36})$/i.test(body.eventId || "")) return res.status(400).json({ message: "Bản ghi gửi thư không hợp lệ." });
        const outlook = await syncOutlookStatus(orders.doc(body.id).collection("mailEvents").doc(body.eventId), checkOutlook);
        return res.status(200).json({ outlook });
      }
      if (body.action === "checkAllOrderOutlook") {
        const limit = Math.max(1, Math.min(30, Number.isInteger(body.limit) ? body.limit : 20));
        const recent = await orders.orderBy("createdAt", "desc").limit(limit).get();
        const tasks = [];
        const failed = [];
        const eventsByOrder = await Promise.all(
          recent.docs.map(async (orderDoc) => {
            const orderData = orderDoc.data();
            const evSnap = await orders.doc(orderDoc.id).collection("mailEvents").orderBy("createdAt", "desc").limit(3).get();
            return { orderDoc, orderData, events: evSnap.docs };
          }),
        );
        for (const { orderDoc, orderData, events } of eventsByOrder) {
          for (const evDoc of events) {
            const ev = evDoc.data();
            const derivedState = effectiveMailState(ev, clock());
            if (["failed", "stuck", "unknown"].includes(derivedState)) {
              failed.push({ orderId: orderDoc.id, orderCode: orderData.code || "", eventId: evDoc.id, recipient: ev.recipient || orderData.customer?.email || "", state: derivedState, errorMessage: ev.errorMessage || "" });
              continue;
            }
            if (ev.state === "sent" || ev.state === "accepted" || ev.trackingId || ev.internetMessageId) {
              tasks.push({ orderId: orderDoc.id, orderCode: orderData.code || "", eventId: evDoc.id, recipient: ev.recipient || orderData.customer?.email || "", ref: orders.doc(orderDoc.id).collection("mailEvents").doc(evDoc.id) });
            }
          }
        }
        const bounced = [];
        const delayed = [];
        const results = {};
        let ok = 0;
        let untracked = 0;
        const maxTasks = tasks.slice(0, 30);
        const batchOutlooks = await syncOutlookBatch(maxTasks, checkOutlook);
        maxTasks.forEach((task, index) => {
          const outlook = batchOutlooks[index];
          results[`${task.orderId}/${task.eventId}`] = outlook;
          if (outlook.state === "bounced") {
            bounced.push({ orderId: task.orderId, orderCode: task.orderCode, eventId: task.eventId, recipient: task.recipient, diagnosticCode: outlook.diagnosticCode || "", webLink: outlook.webLink || "" });
          } else if (outlook.state === "delayed") {
            delayed.push({ orderId: task.orderId, orderCode: task.orderCode, eventId: task.eventId, recipient: task.recipient, diagnosticCode: outlook.diagnosticCode || "" });
          } else if (outlook.state === "untracked" || outlook.state === "not_found") {
            untracked += 1;
          } else {
            ok += 1;
          }
        });
        const issueCount = bounced.length + delayed.length + failed.length;
        const checked = maxTasks.length + failed.length;
        const message = !checked
          ? `Chưa có thư nào trong ${recent.docs.length} đơn gần nhất để kiểm tra.`
          : issueCount > 0
            ? `Đã kiểm tra ${checked} thư (${recent.docs.length} đơn gần nhất): phát hiện ${bounced.length} thư trả lại, ${failed.length} thư lỗi gửi${delayed.length ? `, ${delayed.length} thư gửi chậm` : ""}.`
            : `Đã kiểm tra ${checked} thư (${recent.docs.length} đơn gần nhất): không phát hiện thư lỗi hay bị trả lại.`;
        return res.status(200).json({ checked, scannedOrders: recent.docs.length, ok, untracked, bounced, delayed, failed, results, checkedAt: new Date(clock()).toISOString(), message });
      }
      if (body.action === "sendOrderEmail") {
        if (!uuid(body.id) || !uuid(body.requestId)) return res.status(400).json({ message: "Yêu cầu gửi thư không hợp lệ." });
        const result = await sendOrderConfirmation({ db, orderId: body.id, sendMail, manual: true, requestId: body.requestId, confirmResend: body.confirmResend === true, recoverOnly: body.recoverOnly === true, ...mailActor(user), message: body.message, templateRef: body.templateRef });
        return res.status(200).json({ ...result, message: result.errorMessage || (result.state === "failed" ? "Gửi thư bị lỗi. Xem lịch sử của đơn hàng." : result.state === "unknown" ? "Chưa rõ kết quả gửi. Kiểm tra Microsoft trước khi gửi lại." : "Đã xử lý yêu cầu gửi thư cho đơn hàng.") });
      }
      if (body.action === "restockOrder") {
        if (!uuid(body.id)) throw Object.assign(new Error("Đơn không hợp lệ."), { status: 400 });
        const activity = await db.runTransaction(async (tx) => {
          const ref = orders.doc(body.id); const saved = await tx.get(ref); const order = saved.data();
          if (!saved.exists || order.status !== "cancelled") throw Object.assign(new Error("Chỉ hoàn kho cho đơn đã hủy và đã nhận lại hàng."), { status: 409 });
          if (order.inventory?.state === "restocked") return;
          if (order.inventory?.state !== "deducted") throw Object.assign(new Error("Đơn này chưa có lần trừ kho để hoàn lại."), { status: 409 });
          const returnEntries = Array.isArray(order.inventory.items) && order.inventory.items.length
            ? order.inventory.items.map((item) => [item.productId, item.quantity])
            : [[order.inventory.productId, order.inventory.quantity]];
          const stockRefs = returnEntries.map(([productId]) => db.collection("inventory").doc(productId));
          const stockSnaps = typeof tx.getAll === "function" ? await tx.getAll(...stockRefs) : await Promise.all(stockRefs.map((r) => tx.get(r)));
          const now = new Date(clock());
          let totalReturned = 0;
          for (let i = 0; i < returnEntries.length; i++) {
            const [productId, qty] = returnEntries[i];
            const stock = stockSnaps[i]?.data();
            if (!stock || !Number.isSafeInteger(stock.quantity) || stock.quantity < 0 || stock.quantity + qty > 1_000_000_000) throw Object.assign(new Error("Kiểm tra số tồn kho hiện tại trước khi hoàn hàng."), { status: 409 });
            tx.set(stockRefs[i], { quantity: stock.quantity + qty, version: (stock.version || 0) + 1, updatedAt: now, updatedBy: user.uid }, { merge: true });
            tx.set(db.collection("inventoryMovements").doc(returnEntries.length === 1 ? `return-${body.id}` : `return-${body.id}-${productId}`), { type: "order_return", productId, orderId: body.id, change: qty, before: stock.quantity, after: stock.quantity + qty, createdAt: now, actor: user.uid });
            totalReturned += qty;
          }
          const nextInventory = { ...order.inventory, state: "restocked", restockedAt: now };
          tx.set(ref, { inventory: nextInventory, updatedAt: now, updatedBy: user.uid }, { merge: true });
          return recordOrderActivity(tx, ref, { before: order, after: { ...order, inventory: nextInventory }, user, createdAt: now, action: "stock_returned", quantity: totalReturned });
        });
        return res.status(200).json({ activity: activity || null, message: "Đã ghi nhận nhận lại hàng và hoàn kho." });
      }
      if (body.action === "moderateReview") {
        if (typeof body.id !== "string" || !/^[a-f0-9-]{36}__[a-zA-Z0-9_-]{1,150}$/.test(body.id) || !REVIEW_STATUSES.includes(body.status)) {
          return res.status(400).json({ message: "Đánh giá hoặc trạng thái không hợp lệ." });
        }
        const ref = db.collection("productReviews").doc(body.id);
        const reply = typeof body.reply === "string" ? body.reply.trim().slice(0, 600) : undefined;
        const result = await db.runTransaction(async (tx) => {
          const snap = await tx.get(ref);
          if (!snap.exists) throw Object.assign(new Error("Không tìm thấy đánh giá."), { status: 404 });
          const at = new Date(clock());
          const patch = { status: body.status, moderatedAt: at, moderatedBy: user.uid, ...mailActor(user), updatedAt: at, ...(body.status === "approved" && !snap.data().approvedAt ? { approvedAt: at } : {}), ...(reply !== undefined ? { reply } : {}) };
          tx.set(ref, patch, { merge: true });
          return { ...snap.data(), ...patch };
        });
        const label = { approved: "Đã duyệt — đánh giá hiện trên trang sản phẩm sau ít phút.", rejected: "Đã từ chối — đánh giá không hiển thị.", pending: "Đã chuyển về chờ duyệt." }[body.status];
        return res.status(200).json({ review: { id: body.id, ...result, createdAt: millis(result.createdAt), moderatedAt: millis(result.moderatedAt), approvedAt: millis(result.approvedAt), updatedAt: millis(result.updatedAt) }, message: label });
      }
      if (body.action === "refundOrder") {
        const amount = body.amount;
        const method = typeof body.method === "string" && Object.hasOwn(REFUND_METHODS, body.method) ? body.method : "";
        const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) : "";
        const reference = typeof body.reference === "string" ? body.reference.trim().slice(0, 120) : "";
        if (!uuid(body.id) || !uuid(body.requestId) || !Number.isSafeInteger(amount) || amount <= 0 || !method) {
          return res.status(400).json({ message: "Nhập số tiền hoàn (số nguyên dương) và chọn cách hoàn tiền." });
        }
        const ref = orders.doc(body.id);
        const outcome = await db.runTransaction(async (tx) => {
          const snap = await tx.get(ref);
          if (!snap.exists) throw Object.assign(new Error("Không tìm thấy đơn hàng."), { status: 404 });
          const cur = snap.data();
          const refunds = Array.isArray(cur.refunds) ? cur.refunds : [];
          // Bấm lặp do mạng chậm: cùng requestId thì trả lại kết quả cũ, không hoàn hai lần.
          const repeated = refunds.find((item) => item.id === body.requestId);
          if (repeated) return { repeated: true, refund: repeated, order: cur };
          if (cur.paymentStatus !== "paid") throw Object.assign(new Error(cur.paymentStatus === "refunded" ? "Đơn đã được hoàn đủ tiền." : "Chỉ hoàn tiền cho đơn đã thanh toán."), { status: 409 });
          if (!Number.isSafeInteger(cur.totalAmount) || cur.totalAmount <= 0) throw Object.assign(new Error("Đơn chưa chốt tổng tiền nên chưa thể hoàn tiền."), { status: 409 });
          const already = Number.isSafeInteger(cur.refundedAmount) ? cur.refundedAmount : 0;
          const remaining = cur.totalAmount - already;
          if (amount > remaining) throw Object.assign(new Error(`Số tiền hoàn vượt số còn lại có thể hoàn (${remaining.toLocaleString("vi-VN")} đ).`), { status: 409 });
          const at = new Date(clock());
          const refund = { id: body.requestId, amount, method, reference, note, at, by: user.uid, ...mailActor(user) };
          const refundedAmount = already + amount;
          const full = refundedAmount >= cur.totalAmount;
          const patch = { refunds: [...refunds, refund], refundedAmount, ...(full ? { paymentStatus: "refunded" } : {}), updatedAt: at };
          const transition = await applyOrderTransition(tx, db, ref, cur, patch, user, env, {
            activity: { action: "refunded", details: { refundAmount: amount, refundedAmount, method, reference, note, full } },
          });
          const notify = body.notifyCustomer === true && validOrderEmail(cur.customer?.email);
          if (notify) {
            tx.set(ref.collection("mailEvents").doc("refund-" + body.requestId), {
              type: "orderRefund", recipient: cur.customer.email, manual: false, state: "queued", createdAt: at, updatedAt: at,
            });
          }
          return { refund, order: { ...cur, ...patch }, activity: transition.activity, notify };
        });
        let mailState = null;
        if (outcome.notify) {
          try { mailState = await deliverStatusMail({ db, orderRef: ref, status: "refunded", eventId: "refund-" + body.requestId, sendMail, env }); }
          catch { mailState = "unknown"; }
        }
        const done = outcome.order.paymentStatus === "refunded" ? "Đã hoàn đủ tiền cho đơn." : `Đã ghi nhận hoàn ${outcome.refund.amount.toLocaleString("vi-VN")} đ.`;
        return res.status(200).json({
          refund: { ...outcome.refund, at: millis(outcome.refund.at) },
          refundedAmount: outcome.order.refundedAmount, paymentStatus: outcome.order.paymentStatus,
          activity: outcome.activity || null, mailState,
          message: done + (mailState === "accepted" ? " Đã gửi email thông báo cho khách." : mailState === "failed" ? " Gửi email cho khách thất bại, kiểm tra lịch sử thư." : mailState === "unknown" ? " Chưa xác nhận được kết quả gửi email." : ""),
        });
      }
      if (body.action === "updateOrderMeta") {
        if (!uuid(body.id)) return res.status(400).json({ message: "Đơn hàng không hợp lệ." });
        const internalNote = typeof body.internalNote === "string" ? body.internalNote.trim().slice(0, 1000) : "";
        const trackingCode = typeof body.trackingCode === "string" ? body.trackingCode.trim().slice(0, 120) : "";
        const ref = orders.doc(body.id);
        const snap = await ref.get();
        if (!snap.exists) return res.status(404).json({ message: "Không tìm thấy đơn hàng." });
        const updatedAt = new Date(clock());
        await ref.set({ internalNote, trackingCode, updatedAt, updatedBy: user.uid }, { merge: true });
        return res.status(200).json({ internalNote, trackingCode, message: "Đã lưu mã vận đơn và ghi chú nội bộ." });
      }
      if (!uuid(body.id) || (body.status !== undefined ? !ORDER_STATUSES.includes(body.status) : !["unpaid", "paid"].includes(body.paymentStatus))) return res.status(400).json({ message: "Đơn hàng hoặc trạng thái không hợp lệ." });
      const result = await db.runTransaction(async (tx) => {
        const ref = orders.doc(body.id); const current = await tx.get(ref);
        if (!current.exists) throw Object.assign(new Error("Không tìm thấy đơn hàng."), { status: 404 });
        const cur = current.data();
        if (cur.status === "cancelled" && body.paymentStatus !== undefined && body.paymentStatus !== cur.paymentStatus) {
          throw Object.assign(new Error("Đơn đã hủy không thể cập nhật trạng thái thanh toán."), { status: 409 });
        }
        if (["shipping", "completed"].includes(body.status) && requiresPrepayment(cur)) {
          throw Object.assign(new Error("Chưa nhận đủ tiền chuyển khoản. Đối soát thanh toán trước khi giao hàng."), { status: 409 });
        }
        if (body.status !== undefined && body.status !== cur.status) {
          if (cur.status === "cancelled") throw Object.assign(new Error("Đơn đã hủy không mở lại. Tạo đơn mới để số lượng và lịch sử kho được ghi nhận đúng."), { status: 409 });
          if (!NEXT_ORDER_STATUSES[cur.status]?.includes(body.status)) throw Object.assign(new Error("Không thể chuyển sang trạng thái này từ trạng thái hiện tại."), { status: 409 });
        }
        if (body.status === undefined) {
          if (noPaymentDue(cur)) throw Object.assign(new Error("Đơn này không cần thanh toán."), { status: 409 });
          if (cur.status === "cancelled") throw Object.assign(new Error("Đơn đã hủy không thể cập nhật trạng thái thanh toán."), { status: 409 });
          if (body.paymentStatus === "unpaid") {
            if (cur.status === "completed") throw Object.assign(new Error("Đơn đã hoàn tất không thể bỏ đánh dấu đã thanh toán."), { status: 409 });
            if (cur.inventory?.state === "deducted") throw Object.assign(new Error("Đơn đã trừ kho không thể bỏ đánh dấu đã thanh toán. Nếu khách trả hàng, hãy hủy đơn và hoàn kho."), { status: 409 });
          }
        }
        const nextStatus = body.status ?? cur.status;
        const nextPaymentStatus = noPaymentDue(cur) ? "not_required" : body.status === undefined ? body.paymentStatus
          : body.status === "completed" && cur.paymentStatus !== "refunded" ? "paid" : cur.paymentStatus;
        const metaPatch = {};
        if (typeof body.trackingCode === "string") metaPatch.trackingCode = body.trackingCode.trim().slice(0, 120);
        if (typeof body.internalNote === "string") metaPatch.internalNote = body.internalNote.trim().slice(0, 1000);
        const patch = { status: nextStatus, paymentStatus: nextPaymentStatus, ...metaPatch, updatedAt: new Date(clock()), ...(nextStatus === "completed" && cur.status !== "completed" ? { completedAt: new Date(clock()) } : {}) };
        const transition = await applyOrderTransition(tx, db, ref, cur, patch, user, env);
        const notifyStatus = ["shipping", "completed"].includes(body.status) || (body.status === "cancelled" && body.notifyCustomer === true);
        const missingEmail = notifyStatus && !validOrderEmail(cur.customer?.email);
        if (notifyStatus && cur.status !== body.status && !missingEmail) {
          tx.set(ref.collection("mailEvents").doc("status-" + body.status), {
            type:"orderStatus", orderStatus:body.status, recipient:cur.customer.email, manual:false,
            state:"queued", createdAt:patch.updatedAt, updatedAt:patch.updatedAt,
          });
        }
        const notifyPaidConfirmation = cur.paymentStatus !== "paid" && nextPaymentStatus === "paid" && cur.confirmationMail?.state === "awaiting_payment" && validOrderEmail(cur.customer?.email);
        return { ...transition, ...metaPatch, paymentStatus: nextPaymentStatus, notifyStatus, missingEmail, notifyPaidConfirmation };
      });
      const { notifyStatus, missingEmail, notifyPaidConfirmation, ...updated } = result;
      let mailState = null;
      if (notifyPaidConfirmation && sendMail) {
        try { const outcome = await sendPaymentConfirmedMail({ db, orderId: body.id, sendMail, env }); mailState = outcome?.state || mailState; }
        catch { mailState = "unknown"; }
      }
      if (notifyStatus && !missingEmail) {
        try { mailState = await deliverStatusMail({ db, orderRef:orders.doc(body.id), status:body.status, sendMail, env }); }
        catch { mailState = "unknown"; }
      }
      let message = body.status === "completed"
        ? updated.paymentStatus === "not_required" ? "Đã hoàn tất đơn hàng. Không cần thanh toán." : updated.paymentStatus === "refunded" ? "Đã hoàn tất đơn hàng. Đơn đã hoàn đủ tiền." : "Đã hoàn tất đơn hàng và ghi nhận đã thanh toán."
        : body.status === "cancelled"
          ? "Đã hủy đơn hàng."
          : "Đã cập nhật trạng thái đơn hàng.";
      if (missingEmail) message += " Chưa gửi thư vì đơn thiếu email hợp lệ.";
      if (mailState === "accepted") message += " Dịch vụ email đã tiếp nhận thư gửi khách.";
      if (mailState === "failed") message += " Gửi thư cho khách thất bại. Kiểm tra lịch sử thư.";
      if (mailState === "unknown") message += " Chưa xác nhận được kết quả gửi thư. Kiểm tra lịch sử thư trước khi gửi lại.";
      return res.status(200).json({ ...updated, mailState, message });
    } catch (error) { if (OUTLOOK_ERROR_MESSAGES[error.message]) return res.status(503).json({ code: error.message, message: OUTLOOK_ERROR_MESSAGES[error.message] }); return res.status(error.status || 503).json({ message: error.message === "template_changed" ? "Mẫu đã được sửa hoặc xóa. Chọn lại mẫu hiện tại hoặc soạn nội dung riêng." : error.status ? error.message : "Không tải hoặc cập nhật được đơn hàng." }); }
  };
}
