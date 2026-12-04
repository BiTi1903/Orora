import {audienceRule,audienceCount,eligibleContacts} from "./campaign-audience.js";
import { checkReview, reviewPage, reviewCollection } from "./mail-review.js";
import { mailTransport } from "./mail-transport.js";
import { describeMailError } from "./mail-error.js";
import { safeMailTracking } from "./mail-tracking.js";
import { syncOutlookStatus, syncOutlookBatch, OUTLOOK_ERROR_MESSAGES } from "./outlook-status.js";
import { sameMailDesign } from "../src/lib/mail-design.js";
import { ensureDefaultMailTemplates } from "./default-mail-templates.js";
import { TEMPLATE_KINDS, normalizeTemplateKind, hasOrderTokens } from "../src/lib/template-kinds.js";
import { captureTemplate, recordTemplateUse, templateIdentity } from "./template-snapshot.js";
import { mailActor, resolveMailActors } from "./mail-actor.js";
import { DEFAULT_ORDER_MESSAGE, validateOrderTemplate, renderOrderMessage } from "./order-mail.js";
import { requireAdmin, hasOrderAdminAccess } from "./admin-auth.js";
import { randomUUID, createHash } from "node:crypto";
import { DEFAULT_WELCOME, validateMessage, withUnsubscribe } from "./newsletter-content.js";
import { renderBrandedEmailHtml, renderWelcomeEmailHtml } from "../src/lib/mail-html.js";
import { ORDER_AUTOMATION_STAGES, findMailPreset } from "../src/lib/mail-presets.js";
import { normalizeOrderMailRules } from "../src/lib/order-mail-rules.js";

const millis = (value) => value?.toMillis?.() ?? (value ? new Date(value).getTime() : 0);
const publicContact = (doc) => ({
  id: doc.id, email: doc.data().email, status: doc.data().status,
  mailStatus: doc.data().mailStatus || "", outlook: doc.data().outlook || null, createdAt: millis(doc.data().createdAt),
});
const BUYER_PAGE = 300;
const subscriberId = (email) => createHash("sha256").update(email).digest("hex");
const validId = (value) => typeof value === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(value);

export function createNewsletterAdminHandler({ getDb, verifyToken, sendMail, lookupUser, checkOutlook, env = process.env }) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const reply = (status, data) => res.status(status).json(data);
    if (!["GET", "POST"].includes(req.method)) {
      res.setHeader("Allow", "GET, POST");
      return reply(405, { message: "Phương thức không được hỗ trợ." });
    }
    const worker = req.method === "GET" && req.query?.dispatchCampaign === "1";
    if (worker && (!env.CRON_SECRET || req.headers.authorization !== "Bearer "+env.CRON_SECRET)) return reply(403,{message:"Không có quyền chạy lịch."});
    let user;
    try {
      user = worker ? {uid:"campaign-worker"} : await requireAdmin(req, {
        verifyToken,
        getDb,
        env,
        envKeys: ["NEWSLETTER_ADMIN_UIDS"],
        deniedMessage: "Tài khoản này chưa được cấp quyền gửi email.",
        logAuthError: (failure, error) => {
          const sdkCode = /^(auth|app)\/[a-z0-9-]+$/.test(error.code || "") ? error.code : undefined;
          console.error("Newsletter authentication failed", { code: failure.code, sdkCode });
        },
      });
    } catch (error) {
      return reply(error.status || 403, { ...(error.code ? { code: error.code } : {}), message: error.message });
    }
    if (req.method === "POST") {
      let origin;
      try { origin = new URL(env.NEWSLETTER_SITE_ORIGIN).origin; } catch { return reply(503, { message: "Thiếu NEWSLETTER_SITE_ORIGIN." }); }
      if (req.headers.origin !== origin) return reply(403, { message: "Tên miền gửi yêu cầu không hợp lệ." });
      if (!String(req.headers["content-type"] || "").startsWith("application/json")) return reply(415, { message: "Chỉ nhận dữ liệu JSON." });
      if (Number(req.headers["content-length"] || 0) > 40000) return reply(413, { message: "Nội dung quá dài." });
    }
    try {
      const db = await getDb();
      if (worker) {
        await db.collection("newsletterSettings").doc("campaignWorker").set({lastSeen:Date.now()});
        const due = await db.collection("newsletterCampaigns").where("nextSendAt",">",0).where("nextSendAt","<=",Date.now()).orderBy("nextSendAt").limit(1).get();
        if (!due.docs.length) return reply(200,{idle:true});
        req = {method:"POST",body:{action:"sendBatch",id:due.docs[0].id}};
      }
      const settings = db.collection("newsletterSettings").doc("welcome");
      const campaigns = db.collection("newsletterCampaigns");
      const contacts = db.collection("newsletterSubscribers");
      if (req.method === "GET" && req.query?.mailReviewCount === "1") {
        const snapshot = await db.collection(reviewCollection("newsletter")).where("issueAt", ">", 0).count().get();
        return reply(200, {count:snapshot.data().count});
      }
      if (req.method === "GET" && req.query?.mailReview === "1") return reply(200, await reviewPage(db.collection(reviewCollection("newsletter")), req.query));
      if (req.method === "GET" && req.query?.templates === "1") {
        const cursor = req.query.cursor;
        if (cursor && !validId(cursor)) return reply(400, { message: "Trang mẫu thư không hợp lệ." });
        let query = db.collection("newsletterTemplates").orderBy("__name__").limit(50);
        if (cursor) query = query.startAfter(cursor);
        const [page, typeList] = await Promise.all([query.get(), db.collection("newsletterTemplateTypes").get()]);
        return reply(200, { types: typeList.docs.map((doc) => ({ id: doc.id, name: doc.data().name })), templates: page.docs.map((doc) => ({ id: doc.id, ...doc.data(), kind: normalizeTemplateKind(doc.data().kind), revision: doc.data().revision || 1, createdAt: millis(doc.data().createdAt), updatedAt: millis(doc.data().updatedAt) })), nextCursor: page.docs.length === 50 ? page.docs.at(-1).id : null });
      }
      // Danh sách email người đã đặt hàng (gộp theo email), kèm trạng thái nhận tin nếu có.
      if (req.method === "GET" && req.query?.buyers === "1") {
        const orders = db.collection("orders");
        const cursor = req.query.cursor;
        let query = orders.orderBy("createdAt", "desc").limit(BUYER_PAGE);
        if (cursor) {
          if (!validId(cursor)) return reply(400, { message: "Trang không hợp lệ." });
          const last = await orders.doc(cursor).get();
          if (!last.exists) return reply(400, { message: "Không tìm thấy mốc danh sách. Hãy tải lại." });
          query = query.startAfter(last);
        }
        const page = await query.get();
        const byEmail = new Map();
        for (const doc of page.docs) {
          const order = doc.data();
          const email = String(order.customer?.email || "").trim().toLowerCase();
          if (!email) continue;
          const item = byEmail.get(email) || { id: subscriberId(email), email, name: String(order.customer?.name || "").slice(0, 120), orders: 0, cancelled: 0, lastOrderAt: millis(order.createdAt), lastOrderCode: order.code || doc.id };
          item.orders += 1;
          if (order.status === "cancelled") item.cancelled += 1;
          byEmail.set(email, item);
        }
        const buyers = [...byEmail.values()];
        const people = await Promise.all(buyers.map((item) => contacts.doc(item.id).get()));
        buyers.forEach((item, index) => { item.subscription = people[index].exists ? people[index].data().status || "" : ""; });
        return reply(200, { buyers, nextCursor: page.docs.length === BUYER_PAGE ? page.docs.at(-1).id : null });
      }
      if (req.method === "GET" && req.query?.campaignHistory === "1") {
        let query = campaigns.orderBy("createdAt", "desc").limit(50);
        const cursor = req.query?.cursor;
        if (cursor) {
          if (!validId(cursor)) return reply(400, { message: "Trang không hợp lệ." });
          const last = await campaigns.doc(cursor).get();
          if (!last.exists) return reply(400, { message: "Không tìm thấy mốc lịch sử. Hãy xuất lại." });
          query = query.startAfter(last);
        }
        const page = await query.get();
        return reply(200, { campaigns: page.docs.map((doc) => {
          const item = doc.data();
          return { id: doc.id, subject: item.subject || "", text: item.text || "", templateName: item.templateName || "", templateRevision: item.templateRevision || 0, actor: item.actor || item.createdBy || "", actorName: item.actorName || "", actorEmail: item.actorEmail || "", createdAt: millis(item.createdAt) };
        }), nextCursor: page.docs.length === 50 ? page.docs.at(-1).id : null });
      }
      if (req.method === "GET") {
        const cursor = req.query?.cursor;
        if (cursor && !/^[a-f0-9]{64}$/.test(cursor)) return reply(400, { message: "Trang không hợp lệ." });
        let query = contacts.orderBy("__name__").limit(50);
        if (cursor) query = query.startAfter(cursor);
        const extraStages = ORDER_AUTOMATION_STAGES.filter((item) => item.stage !== "received");
        const [page, welcome, history, orderTemplate, workerStatus, orderMailRulesSnap, ...stageDocs] = await Promise.all([
          query.get(), settings.get(), campaigns.orderBy("createdAt", "desc").limit(20).get(),
          db.collection("newsletterSettings").doc("orderConfirmation").get(),
          db.collection("newsletterSettings").doc("campaignWorker").get(),
          db.collection("newsletterSettings").doc("orderMailRules").get(),
          ...extraStages.map((item) => db.collection("newsletterTemplates").doc(item.presetId).get()),
        ]);
        const receivedTemplate = orderTemplate.exists ? { ...validateOrderTemplate(orderTemplate.data()), ...templateIdentity(orderTemplate.data()) } : DEFAULT_ORDER_MESSAGE;
        const orderAutomations = { received: receivedTemplate };
        extraStages.forEach((item, index) => {
          const snap = stageDocs[index];
          const preset = findMailPreset(item.presetId);
          orderAutomations[item.stage] = snap?.exists
            ? { ...validateOrderTemplate(snap.data()), templateId: snap.id, templateName: snap.data()?.name || preset?.name || item.label, templateRevision: snap.data()?.revision || 1 }
            : (preset ? validateOrderTemplate(preset) : DEFAULT_ORDER_MESSAGE);
        });
        const orderMailRules = normalizeOrderMailRules(orderMailRulesSnap.exists ? orderMailRulesSnap.data() : {});
        const emailCache = new Map();
        const campaignHistory = await Promise.all(history.docs.map(async (doc) => {
          const data = doc.data();
          let recipientEmails = data.recipientEmails;
          if (data.recipientIds && !Array.isArray(recipientEmails)) {
            recipientEmails = await Promise.all(data.recipientIds.map(async (id) => {
              if (!emailCache.has(id)) emailCache.set(id, contacts.doc(id).get().then((person) => person.data()?.email || ""));
              return emailCache.get(id);
            }));
          }
          return { id: doc.id, ...data, ...(recipientEmails ? { recipientEmails } : {}), actor: data.actor || data.createdBy || "", manual: true, createdAt: millis(data.createdAt) };
        }));
        return reply(200, {
          workerLastSeen:workerStatus?.data()?.lastSeen || null,
          contacts: page.docs.map(publicContact),
          nextCursor: page.docs.length === 50 ? page.docs.at(-1).id : null,
          orderTemplate: receivedTemplate,
          orderAutomations,
          orderMailRules,
          welcome: welcome.exists ? { ...validateMessage(welcome.data()), ...templateIdentity(welcome.data()) } : DEFAULT_WELCOME,
          campaigns: await resolveMailActors(campaignHistory, lookupUser),
        });
      }
      let body;
      try { body = typeof req.body === "string" ? JSON.parse(req.body) : req.body; }
      catch { return reply(400, { message: "Dữ liệu không hợp lệ." }); }
      if (!body || typeof body !== "object" || Buffer.byteLength(JSON.stringify(body)) > 40000) return reply(400, { message: "Dữ liệu không hợp lệ." });
      if (body.action === "countAudience") return reply(200,{count:await audienceCount(db,contacts,audienceRule(body.segment,body.productId))});
      if (body.action === "cancelScheduledCampaign" && validId(body.id)) {
        const campaign = campaigns.doc(body.id);
        const cancelled = await db.runTransaction(async tx => {
          const saved = (await tx.get(campaign)).data();
          if (saved?.status !== "queued" || saved.leaseUntil > Date.now()) return false;
          tx.set(campaign,{nextSendAt:null,status:"cancelled"},{merge:true});
          return true;
        });
        return reply(cancelled ? 200 : 409,{message:cancelled ? "Đã hủy các đợt gửi còn lại." : "Trạng thái vừa thay đổi. Hãy tải lại lịch sử."});
      }
      if (body.action === "checkReview") return reply(200, await checkReview(db, "newsletter", body.ids, checkOutlook));
      if (body.action === "campaignDeliveryStatuses") {
        if (!validId(body.id) || (body.cursor && !/^[a-f0-9]{64}$/.test(body.cursor))) return reply(400, { message: "Thư hoặc trang không hợp lệ." });
        let query = campaigns.doc(body.id).collection("deliveries").orderBy("__name__").limit(50);
        if (body.cursor) query = query.startAfter(body.cursor);
        const page = await query.get();
        return reply(200, { deliveries: page.docs.map((doc) => ({ id: doc.id, email: doc.data().email, status: doc.data().status, errorCode: doc.data().errorCode || "", errorMessage: doc.data().errorMessage || "", outlook: doc.data().outlook || null })), nextCursor: page.docs.length === 50 ? page.docs.at(-1).id : null });
      }
      if (body.action === "checkCampaignOutlook") {
        if (!validId(body.id) || !/^[a-f0-9]{64}$/.test(body.deliveryId || "")) return reply(400, { message: "Bản ghi gửi thư không hợp lệ." });
        const ref = campaigns.doc(body.id).collection("deliveries").doc(body.deliveryId);
        const outlook = await syncOutlookStatus(ref, checkOutlook, { recipient: (await ref.get()).data()?.email || "" });
        if (outlook.state === "bounced") {
          const contactRef = contacts.doc(body.deliveryId);
          if ((await contactRef.get()).exists) {
            await contactRef.set({ status: "bounced", bouncedAt: new Date(), updatedAt: new Date() }, { merge: true });
          }
        }
        return reply(200, { outlook });
      }
      if (body.action === "checkCampaignBatchOutlook") {
        if (!validId(body.id)) return reply(400, { message: "Thư không hợp lệ." });
        const limit = Math.max(1, Math.min(30, Number.isInteger(body.limit) ? body.limit : 30));
        const page = await campaigns.doc(body.id).collection("deliveries").orderBy("__name__").limit(limit).get();
        const items = page.docs.map((doc) => ({
          id: doc.id,
          ref: campaigns.doc(body.id).collection("deliveries").doc(doc.id),
          override: { recipient: doc.data().email || "" },
        }));
        const outlooks = await syncOutlookBatch(items, checkOutlook);
        const results = {};
        let bouncedCount = 0;
        const bouncedContactUpdates = [];
        items.forEach((item, idx) => {
          const outlook = outlooks[idx];
          results[item.id] = outlook;
          if (outlook?.state === "bounced") {
            bouncedCount += 1;
            bouncedContactUpdates.push(item.id);
          }
        });
        if (bouncedContactUpdates.length) {
          const now = new Date();
          await Promise.all(bouncedContactUpdates.map(async (contactId) => {
            const contactRef = contacts.doc(contactId);
            if ((await contactRef.get()).exists) {
              await contactRef.set({ status: "bounced", bouncedAt: now, updatedAt: now }, { merge: true });
            }
          }));
        }
        return reply(200, {
          checked: items.length,
          bouncedCount,
          results,
          message: bouncedCount > 0
            ? `Đã kiểm tra ${items.length} người nhận: phát hiện ${bouncedCount} địa chỉ bị trả lại (đã tự động chuyển sang Bị trả lại).`
            : `Đã kiểm tra ${items.length} người nhận: chưa phát hiện thư bị trả lại.`,
        });
      }
      if (body.action === "checkWelcomeOutlook") {
        if (!/^[a-f0-9]{64}$/.test(body.id || "")) return reply(400, { message: "Email không hợp lệ." });
        const ref = contacts.doc(body.id); const person = await ref.get();
        const outlook = await syncOutlookStatus(ref, checkOutlook, { ...(person.data()?.welcomeTracking || {}), recipient: person.data()?.email || "" });
        if (outlook.state === "bounced" && person.exists) {
          await ref.set({ status: "bounced", bouncedAt: new Date(), updatedAt: new Date() }, { merge: true });
        }
        return reply(200, { outlook });
      }
      if (body.action === "addTemplateType") {
        const name = typeof body.name === "string" ? body.name.trim() : "";
        if (!name || name.length > 60) return reply(400, { message: "Nhập tên loại mẫu từ 1 đến 60 ký tự." });
        const id = `type-${createHash("sha256").update(name.normalize("NFC").toLowerCase()).digest("hex").slice(0, 24)}`;
        const ref = db.collection("newsletterTemplateTypes").doc(id);
        const type = await db.runTransaction(async (tx) => { const saved = await tx.get(ref); if (saved.exists) return { id, name: saved.data().name }; tx.set(ref, { name, createdAt: new Date(), createdBy: user.uid }); return { id, name }; });
        return reply(200, { type, message: "Đã thêm loại mẫu." });
      }
      if (body.action === "ensureDefaultTemplates") {
        const created = await ensureDefaultMailTemplates(db, user);
        return reply(200, { created, message: "Hai mẫu tự động hiện có đã sẵn sàng trong danh sách." });
      }
      if (body.action === "deleteLibraryTemplate") {
        if (!validId(body.id)) return reply(400, { message: "Mẫu thư không hợp lệ." });
        await db.collection("newsletterTemplates").doc(body.id).delete();
        return reply(200, { id: body.id, message: "Đã xóa mẫu khỏi kho. Mẫu tự động và lịch sử thư vẫn được giữ." });
      }
      if (body.action === "saveLibraryTemplate") {
        if (!validId(body.id) || typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 100 || !Object.hasOwn(TEMPLATE_KINDS, normalizeTemplateKind(body.kind))) return reply(400, { message: "Nhập tên mẫu (tối đa 100 ký tự) và chọn loại mẫu hợp lệ." });
        const kind = normalizeTemplateKind(body.kind);
        const message = kind === "welcome_auto" ? validateMessage(body) : validateOrderTemplate(body);
        if (kind === "welcome_auto" && hasOrderTokens(message)) throw new Error("order_context_required");
        const ref = db.collection("newsletterTemplates").doc(body.id);
        await db.runTransaction(async (tx) => {
          const saved = await tx.get(ref);
          let category = null;
          if (body.categoryId) {
            if (kind !== "private" || !validId(body.categoryId)) throw new Error("invalid_template_type");
            const type = await tx.get(db.collection("newsletterTemplateTypes").doc(body.categoryId));
            if (!type.exists) throw new Error("invalid_template_type");
            category = { id: type.id, name: type.data().name };
          }
          const updatedAt = new Date();
          const previous = saved.data() || {};
          const changed = !sameMailDesign(previous.design, message.design) || ["name", "kind", "subject", "text", "categoryId"].some((key) => (key === "kind" ? normalizeTemplateKind(previous[key]) : key === "categoryId" ? previous[key] || "" : previous[key]) !== ({ name: body.name.trim(), kind, ...message, categoryId: category?.id || "" })[key]);
          tx.set(ref, { ...previous, design: message.design || null, name: body.name.trim(), kind, categoryId: category?.id || "", categoryName: category?.name || "", ...message, ...mailActor(user), revision: saved.exists ? (previous.revision || 1) + (changed ? 1 : 0) : 1, usageTracked: saved.exists ? previous.usageTracked === true : true, sentCount: previous.sentCount || 0, usedRevisions: previous.usedRevisions || [], createdAt: saved.exists ? previous.createdAt : updatedAt, updatedAt });
        });
        return reply(200, { id: body.id, message: "Đã lưu vào Mẫu Thư. Chưa gửi email hoặc thay đổi mẫu tự động." });
      }
      if (body.action === "saveOrderTemplate") {
        let message;
        try { message = validateOrderTemplate(body); } catch { return reply(400, { message: "Kiểm tra tiêu đề, nội dung và tên biến trong mẫu thư đơn hàng." }); }
        const stage = typeof body.stage === "string" && body.stage.trim() ? body.stage.trim() : "received";
        const stageMeta = ORDER_AUTOMATION_STAGES.find((item) => item.stage === stage);
        if (!stageMeta) return reply(400, { message: "Loại thư đơn hàng tự động không hợp lệ." });
        if (stage === "received") {
          await db.runTransaction(async (tx) => {
            const current = await tx.get(db.collection("newsletterSettings").doc("orderConfirmation"));
            const snapshot = body.templateRef ? await captureTemplate(tx, db, body.templateRef, message, ["order_auto", "private"]) : current.exists && current.data().subject === message.subject && current.data().text === message.text && sameMailDesign(current.data().design, message.design) ? templateIdentity(current.data()) : {};
            tx.set(db.collection("newsletterSettings").doc("orderConfirmation"), { ...message, ...snapshot, updatedAt: new Date(), updatedBy: user.uid });
          });
          return reply(200, { message: "Đã lưu mẫu thư xác nhận đơn hàng." });
        }
        const preset = findMailPreset(stageMeta.presetId);
        const ref = db.collection("newsletterTemplates").doc(stageMeta.presetId);
        await db.runTransaction(async (tx) => {
          const saved = await tx.get(ref);
          const previous = saved.data() || {};
          const updatedAt = new Date();
          const changed = !sameMailDesign(previous.design, message.design) || previous.subject !== message.subject || previous.text !== message.text;
          tx.set(ref, {
            ...previous,
            name: previous.name || preset?.name || stageMeta.label,
            kind: previous.kind || preset?.kind || "private",
            design: message.design || null,
            ...message,
            ...mailActor(user),
            revision: saved.exists ? (previous.revision || 1) + (changed ? 1 : 0) : 1,
            usageTracked: saved.exists ? previous.usageTracked === true : false,
            sentCount: previous.sentCount || 0,
            usedRevisions: previous.usedRevisions || [],
            createdAt: saved.exists ? previous.createdAt : updatedAt,
            updatedAt,
          });
        });
        return reply(200, { message: `Đã lưu mẫu thư tự động "${stageMeta.label}".` });
      }
      if (body.action === "saveOrderMailRules") {
        const ref = db.collection("newsletterSettings").doc("orderMailRules");
        const nextRules = await db.runTransaction(async (tx) => {
          const current = await tx.get(ref);
          const merged = normalizeOrderMailRules({
            ...(current.exists ? current.data() : {}),
            ...(body.rules && typeof body.rules === "object" ? body.rules : {}),
          });
          tx.set(ref, { ...merged, updatedAt: new Date(), updatedBy: user.uid });
          return merged;
        });
        return reply(200, { orderMailRules: nextRules, message: "Đã lưu quy tắc gửi thư đơn hàng tự động." });
      }
      if (body.action === "syncDefaultOrderTemplates") {
        const targetStages = body.all === true
          ? ORDER_AUTOMATION_STAGES
          : ORDER_AUTOMATION_STAGES.filter((item) => item.stage === body.stage);
        if (!targetStages.length) return reply(400, { message: "Chọn loại mẫu thư cần đồng bộ." });
        const synced = {};
        const now = new Date();
        for (const stageMeta of targetStages) {
          const preset = findMailPreset(stageMeta.presetId);
          if (!preset) continue;
          const message = validateOrderTemplate(preset);
          if (stageMeta.stage === "received") {
            await db.collection("newsletterSettings").doc("orderConfirmation").set({
              ...message,
              updatedAt: now,
              updatedBy: user.uid,
            });
            synced.received = message;
          } else {
            const ref = db.collection("newsletterTemplates").doc(stageMeta.presetId);
            await db.runTransaction(async (tx) => {
              const saved = await tx.get(ref);
              const previous = saved.data() || {};
              tx.set(ref, {
                ...previous,
                name: preset.name,
                kind: previous.kind || preset.kind || "private",
                ...message,
                design: message.design || null,
                ...mailActor(user),
                revision: saved.exists ? (previous.revision || 1) + 1 : 1,
                usageTracked: saved.exists ? previous.usageTracked === true : false,
                sentCount: previous.sentCount || 0,
                usedRevisions: previous.usedRevisions || [],
                createdAt: saved.exists ? previous.createdAt : now,
                updatedAt: now,
              });
            });
            synced[stageMeta.stage] = message;
          }
        }
        return reply(200, {
          synced,
          message: body.all === true
            ? "Đã đồng bộ toàn bộ mẫu thư đơn hàng về chuẩn mới (1. Đã xác nhận · 2. Đang giao hàng · 3. Hoàn tất)."
            : `Đã đồng bộ mẫu “${targetStages[0].label}” về chuẩn mới.`,
        });
      }
      if (body.action === "saveWelcome") {
        const message = validateMessage(body);
        if (hasOrderTokens(message)) throw new Error("order_context_required");
        await db.runTransaction(async (tx) => {
          const current = await tx.get(settings);
          const snapshot = body.templateRef ? await captureTemplate(tx, db, body.templateRef, message, ["welcome_auto", "private"]) : current.exists && current.data().subject === message.subject && current.data().text === message.text && sameMailDesign(current.data().design, message.design) ? templateIdentity(current.data()) : {};
          tx.set(settings, { ...message, ...snapshot, updatedAt: new Date(), updatedBy: user.uid });
        });
        return reply(200, { message: "Đã lưu mẫu thư gửi cho người đăng ký mới." });
      }
      if (body.action === "manageContacts") {
        const operations = { activate: "active", pause: "paused", delete: "deleted" };
        if (!Object.hasOwn(operations, body.operation) || !Array.isArray(body.ids) || !body.ids.length || body.ids.length > 100 || body.ids.some((id) => typeof id !== "string" || !/^[a-f0-9]{64}$/.test(id))) {
          return reply(400, { message: "Chọn thao tác hợp lệ và từ 1 đến 100 email mỗi lần." });
        }
        const ids = [...new Set(body.ids)];
        const updated = await db.runTransaction(async (tx) => {
          const refs = ids.map((id) => contacts.doc(id));
          const snapshots = await tx.getAll(...refs);
          const changed = [];
          snapshots.forEach((snapshot, index) => {
            if (!snapshot.exists) return;
            if (body.operation === "delete") tx.delete(refs[index]);
            else tx.set(refs[index], { status: operations[body.operation], updatedAt: new Date(), updatedBy: user.uid }, { merge: true });
            changed.push({ id: ids[index], status: operations[body.operation] });
          });
          return changed;
        });
        const labels = { activate: "chuyển sang hoạt động", pause: "tạm ngưng", delete: "xóa khỏi danh sách" };
        return reply(200, { updated, message: `Đã ${labels[body.operation]} ${updated.length} email.` });
      }
      if (body.action === "unsubscribe") {
        if (!/^[a-f0-9]{64}$/.test(body.id || "")) return reply(400, { message: "Email không hợp lệ." });
        const ref = contacts.doc(body.id);
        await db.runTransaction(async (tx) => {
          if ((await tx.get(ref)).exists) tx.set(ref, { status: "unsubscribed", unsubscribedAt: new Date(), updatedAt: new Date() }, { merge: true });
        });
        return reply(200, { message: "Đã ngừng gửi đến email này." });
      }
      if (body.action === "sendTest") {
        const rawEmail = body.testEmail === undefined ? user.email : body.testEmail;
        const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
        if (email.length > 254 || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) {
          return reply(400, { message: "Nhập một địa chỉ email hợp lệ để nhận thư." });
        }
        let message = validateMessage(body);
        const siteOrigin = env?.NEWSLETTER_SITE_ORIGIN || "https://ororavn.com";
        const contactEmail = env?.MS_SENDER_EMAIL || "sales@ororavn.com";
        if (body.mailType === "order") {
          let order;
          if (body.orderId) {
            if (!(await hasOrderAdminAccess(user, { getDb, env }))) return reply(403, { message: "Tài khoản chưa có quyền xem đơn để gửi thử." });
            if (!validId(body.orderId)) return reply(400, { message: "Đơn gửi thử không hợp lệ." });
            const saved = await db.collection("orders").doc(body.orderId).get();
            if (!saved.exists) return reply(404, { message: "Không tìm thấy đơn gửi thử." });
            order = saved.data();
          } else order = { code: "OR-GUI-THU", customer: { name: "Khách thử nghiệm", email, phone: "0900000000", address: "123 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh" }, product: { name: "Sản phẩm minh họa", priceText: "250000", unitPrice: 250000 }, quantity: 1, subtotal: 250000, shippingFee: 25000, totalAmount: 275000, paymentMethod: "cod", paymentStatus: "unpaid", createdAt: new Date() };
          let bankInfo = null;
          if (order?.paymentMethod === "bank_transfer") {
            try {
              const homeSnap = await db.collection("settings").doc("home").get();
              bankInfo = homeSnap?.exists ? homeSnap.data()?.productDetailStyles?.purchaseOptions || null : null;
            } catch { /* ignore */ }
          }
          message = renderOrderMessage(validateOrderTemplate(body), order, env, { bankInfo });
        } else if (body.mailType && hasOrderTokens(message)) {
          throw new Error("order_context_required");
        } else if (body.mailType === "registration") {
          message = { ...message, html: renderWelcomeEmailHtml({ ...message, siteOrigin, contactEmail }) };
        } else {
          message = { ...message, html: renderBrandedEmailHtml({ ...message, siteOrigin, contactEmail }) };
        }
        await sendMail(email, message);
        return reply(200, { message: `MS đã nhận thư gửi tới ${email}. Kiểm tra cả mục thư rác.` });
      }
      if (!["createCampaign", "sendBatch"].includes(body.action) || !validId(body.id)) return reply(400, { message: "Thao tác không hợp lệ." });
      if (!env.MS_TENANT_ID || !env.MS_CLIENT_ID || !env.MS_CLIENT_SECRET) return reply(503, { message: "Chưa cấu hình Microsoft 365 trên máy chủ." });
      const campaign = campaigns.doc(body.id);
      if (body.action === "createCampaign") {
        const queued = body.background === true;
        const scheduledAt = body.scheduledAt ?? Date.now();
        if (queued && !env.CRON_SECRET) return reply(503,{message:"Chưa cấu hình CRON_SECRET để gửi nền."});
        if (queued) {
          const workerState = await db.collection("newsletterSettings").doc("campaignWorker").get();
          if (!(workerState.data()?.lastSeen > Date.now()-3600000)) return reply(503,{message:"Chưa thấy tác vụ gửi nền chạy trong giờ qua. Kiểm tra workflow gửi chiến dịch và CRON_SECRET hoặc chọn gửi trong tab."});
        }
        if (queued && (!Number.isSafeInteger(scheduledAt) || (body.scheduledAt != null && scheduledAt <= Date.now()))) return reply(400,{message:"Giờ gửi chưa hợp lệ."});
        const message = validateMessage(body);
        if (hasOrderTokens(message)) throw new Error("order_context_required");
        const recipientIds = body.recipientIds === undefined ? null : body.recipientIds;
        if (recipientIds !== null && (!Array.isArray(recipientIds) || !recipientIds.length || recipientIds.length > 100 || recipientIds.some((id) => typeof id !== "string" || !/^[a-f0-9]{64}$/.test(id)))) return reply(400, { message: "Chọn từ 1 đến 100 email đang hoạt động." });
        const audience = audienceRule(body.segment,body.productId);
        if (recipientIds && audience.segment !== "all") throw new Error("invalid_audience");
        const recipients = recipientIds === null ? null : [...new Set(recipientIds)].sort();
        await db.runTransaction(async (tx) => {
          const existing = await tx.get(campaign);
          if (existing.exists) {
            const saved = existing.data();
            if ((saved.segment || "all") !== audience.segment || (saved.productId || "") !== audience.productId || !sameMailDesign(saved.design, message.design) || saved.subject !== message.subject || saved.text !== message.text || JSON.stringify(saved.recipientIds || null) !== JSON.stringify(recipients)) throw new Error("campaign_conflict");
            return;
          }
          let recipientEmails = null;
          if (recipients) {
            const people = await tx.getAll(...recipients.map((id) => contacts.doc(id)));
            if (people.some((person) => !person.exists || person.data().status !== "active")) throw new Error("invalid_recipients");
            recipientEmails = people.map((person) => person.data().email);
          }
          const snapshot = await captureTemplate(tx, db, body.templateRef, message, "general");
          tx.set(campaign, { ...message, ...audience, ...snapshot, templateName: snapshot.templateName || "Thư soạn riêng cho khách", recipientIds: recipients, recipientEmails, createdAt: new Date(), createdBy: user.uid, ...mailActor(user), ...(queued ? {status:"queued", scheduledAt, nextSendAt:scheduledAt} : {status:"draft"}), cursor: null, accepted: 0, failed: 0, unknown: 0 });
        });
        return reply(200, { id: body.id, message: "Đã tạo thư. Chưa gửi email." });
      }
      withUnsubscribe({ subject: "check", text: "check" }, "0".repeat(64), env);
      const lease = randomUUID();
      const state = await db.runTransaction(async (tx) => {
        const saved = await tx.get(campaign);
        if (!saved.exists) throw new Error("campaign_missing");
        const data = saved.data();
        if (worker && (!Number.isFinite(data.nextSendAt) || data.nextSendAt > Date.now())) throw new Error("campaign_busy");
        if (data.status === "cancelled") throw new Error("campaign_conflict");
        if (data.scheduledAt > Date.now()) throw new Error("campaign_busy");
        if (data.status === "completed") return data;
        if (data.leaseUntil > Date.now()) throw new Error("campaign_busy");
        tx.set(campaign, { lease, ...(worker ? {nextSendAt:Date.now()+120000} : {}), leaseUntil: Date.now() + 120000, status: "sending" }, { merge: true });
        return data;
      });
      if (state.status === "completed") return reply(200, { completed: true, campaign: { id: body.id, ...state } });
      let query = contacts.orderBy("__name__").limit(20);
      if (state.cursor) query = query.startAfter(state.cursor);
      let lastError = null;
      let sent = 0;
      let paused = false;
      let cursor = state.cursor;
      try {
        const page = state.recipientIds
          ? { docs: await Promise.all(state.recipientIds.filter((id) => !state.cursor || id > state.cursor).slice(0, 20).map((id) => contacts.doc(id).get())) }
          : await query.get();
        const allowed = state.segment && state.segment !== "all"
          ? new Set((await eligibleContacts(db,page.docs,state)).map(doc=>doc.id)) : null;
        for (const doc of page.docs) {
          if (allowed && !allowed.has(doc.id)) {cursor=doc.id;continue;}
          const delivery = campaign.collection("deliveries").doc(doc.id);
          const claim = await db.runTransaction(async (tx) => {
            const [current, prior, person] = await tx.getAll(campaign, delivery, contacts.doc(doc.id));
            if (current.data().lease !== lease) throw new Error("campaign_busy");
            if (prior.exists) {
              if (prior.data().status === "sending") {
                tx.set(delivery, { status: "unknown", updatedAt: new Date() }, { merge: true });
                tx.set(campaign, { unknown: (current.data().unknown || 0) + 1 }, { merge: true });
              }
              return null;
            }
            const contact = person.data();
            if (!contact || contact.status !== "active" || millis(contact.consentAt || contact.createdAt) > millis(state.createdAt)) return null;
            tx.set(delivery, { status: "sending", email: contact.email, startedAt: new Date() });
            return contact;
          });
          if (claim) {
            let result = "accepted"; let tracking = {}; let diagnostic = {};
            let recipientRejected = false;
            try {
              tracking = safeMailTracking(await sendMail(claim.email, withUnsubscribe(validateMessage(state), doc.id, env)));
            } catch (error) {
              tracking = safeMailTracking(error.mailTracking);
              diagnostic = describeMailError(error); lastError = diagnostic;
              recipientRejected = /^5\.1\.\d+$/.test(error.smtp?.enhancedCode || "")
                || error.recipientRejected === true
                || error.message === "mail_recipient_rejected";
              // A timeout may happen AFTER Microsoft accepts a message. Never resend it automatically.
              result = recipientRejected || ["mail_auth_failed", "mail_send_failed", "mail_configuration_missing", "mail_smtp_auth_failed", "mail_smtp_connection_failed", "mail_transport_invalid"].includes(error.message) ? "failed" : "unknown";
              if (!recipientRejected) paused = true;
            }
            await db.runTransaction(async (tx) => {
              const current = await tx.get(campaign);
              if (current.data().lease !== lease) throw new Error("campaign_busy");
              if (result === "accepted" && !(current.data().accepted > 0)) await recordTemplateUse(tx, db, current.data());
              tx.set(delivery, { status: result, ...diagnostic, ...tracking, updatedAt: new Date() }, { merge: true });
              tx.set(campaign, { [result]: (current.data()[result] || 0) + 1 }, { merge: true });
              if (recipientRejected) {
                tx.set(contacts.doc(doc.id), { status: "bounced", bouncedAt: new Date(), updatedAt: new Date() }, { merge: true });
              }
            });
            sent += 1;
          }
          cursor = doc.id;
          if (paused || sent >= (mailTransport(env) === "smtp" ? 1 : 2)) break;
        }
        const completed = !paused && page.docs.length < 20 && (!page.docs.length || cursor === page.docs.at(-1).id);
        await db.runTransaction(async (tx) => {
          const current = await tx.get(campaign);
          if (current.data().lease !== lease) throw new Error("campaign_busy");
          tx.set(campaign, { cursor, pauseReason:paused ? lastError?.errorMessage || "Kiểm tra kết quả gửi." : "", status: completed ? "completed" : worker && !paused ? "queued" : "paused", ...(state.scheduledAt ? {nextSendAt:completed || paused || !worker ? null : Date.now()} : {}), leaseUntil: 0, updatedAt: new Date() }, { merge: true });
        });
        if (worker) return reply(200,{processed:true,completed,paused});
        const saved = (await campaign.get()).data();
        return reply(200, { completed, paused, ...(lastError ? { message: lastError.errorMessage } : {}), campaign: { id: body.id, ...saved } });
      } catch (error) {
        // Release only our lease. Reserved deliveries remain non-retryable if their outcome is unknown.
        await db.runTransaction(async (tx) => {
          const current = await tx.get(campaign);
          if (current.data()?.lease === lease) tx.set(campaign, { status: "paused", pauseReason:"Đợt gửi bị gián đoạn. Kiểm tra cấu hình gửi và kết quả trước khi tiếp tục.", ...(worker ? {nextSendAt:null} : {}), leaseUntil: 0 }, { merge: true });
        });
        throw error;
      }
    } catch (error) {
      if (OUTLOOK_ERROR_MESSAGES[error.message]) return reply(503, { code: error.message, message: OUTLOOK_ERROR_MESSAGES[error.message] });
      if (error.message === "mail_smtp_auth_failed" && error.smtp) {
        const hints = {
          smtp_auth_disabled: "Microsoft báo SMTP AUTH vẫn bị vô hiệu hóa. Đối chiếu cấu hình hộp thư và chính sách tổ chức trước khi thay đổi.",
          security_policy: "Microsoft báo bị chặn bởi chính sách bảo mật. Không tự tắt MFA hoặc bảo mật toàn tổ chức.",
          access_token_invalid: "Microsoft báo token không hợp lệ hoặc hết hạn. Kiểm tra quyền SMTP của ứng dụng.",
          authentication_rejected: "Kiểm tra SMTP.SendAsApp, consent, service principal và quyền hộp thư trong Exchange.",
        };
        const codes = [error.smtp.responseCode, error.smtp.enhancedCode].filter(Boolean).join(" ");
        console.error("Newsletter SMTP authentication rejected", error.smtp);
        return reply(503, {
          code: "mail_smtp_auth_failed",
          smtp: error.smtp,
          message: `SMTP OAuth2 bị từ chối${codes ? ` (${codes})` : ""}. ${hints[error.smtp.reason] || hints.authentication_rejected}`,
        });
      }
      const messages = {
        mail_transport_invalid: [503, "MS_MAIL_TRANSPORT phải là smtp hoặc graph."],
        mail_smtp_auth_failed: [503, "SMTP OAuth2 bị từ chối. Kiểm tra Application SMTP.SendAsApp, admin consent, service principal và quyền hộp thư trong Exchange, cùng SMTP AUTH của hộp thư."],
        mail_smtp_connection_failed: [503, "Chưa kết nối được smtp.office365.com:587 bằng STARTTLS. Kiểm tra kết nối đi ra từ máy chủ."],
        mail_smtp_outcome_unknown: [503, "Kết nối SMTP bị gián đoạn, chưa rõ thư đã được nhận hay chưa. Kiểm tra hộp thư trước khi gửi lại."],
        mail_auth_failed: [503, "Microsoft từ chối xác thực. Kiểm tra Tenant ID, Client ID và Client Secret (giá trị, không phải Secret ID)."],
        mail_send_failed: [503, "Microsoft chưa chấp nhận gửi thư. Kiểm tra quyền của phương thức gửi đang chọn, admin consent, phạm vi hộp thư và hạn mức gửi."],
        mail_configuration_missing: [503, "Thiếu cấu hình Microsoft 365 trên máy chủ."],
        order_context_required: [400, "Mẫu có biến đơn hàng chỉ dùng khi gửi cho một đơn cụ thể, không dùng cho thư chào mừng hoặc gửi danh sách khách."],
        invalid_template_type: [400, "Loại mẫu đã chọn không hợp lệ. Hãy tải lại danh sách loại."],
        invalid_order_token: [400, "Tên biến trong mẫu đơn hàng chưa hợp lệ."],
        invalid_message: [400, "Nhập tiêu đề (tối đa 200 ký tự) và nội dung (tối đa 20.000 ký tự)."],
        invalid_product_card:[400,"Điền tên sản phẩm và kiểm tra các đường dẫn HTTPS trên thẻ sản phẩm."],
        invalid_audience: [400,"Chọn nhóm khách và sản phẩm hợp lệ."],
        invalid_recipients: [400, "Một email đã ngừng hoạt động hoặc bị xóa. Tải lại danh sách người nhận trước khi gửi."],
        template_changed: [409, "Mẫu đã được sửa hoặc xóa. Chọn lại mẫu hiện tại, hoặc sửa nội dung để gửi như thư soạn riêng."],
        campaign_conflict: [409, "Mã thư đã dùng cho nội dung khác."],
        campaign_missing: [404, "Không tìm thấy thư."],
        campaign_busy: [409, "Thư đang được gửi ở một phiên khác. Vui lòng chờ tối đa 2 phút rồi tải lại."],
        unsubscribe_configuration_missing: [503, "Chưa cấu hình NEWSLETTER_UNSUBSCRIBE_SECRET (ít nhất 32 ký tự)."],
      };
      const [status, message] = messages[error.message] || [503, "Chưa thực hiện được. Kiểm tra cấu hình Firebase/Microsoft trên máy chủ và thử lại."];
      return reply(status, { message });
    }
  };
}
