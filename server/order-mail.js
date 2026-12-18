import { millis, sha256 } from "./values.js";
import { canRemind, unpaidOrderSettings } from "./payment-state.js";
import { findMailPreset } from "../src/lib/mail-presets.js";
import { reviewRecord } from "./mail-review.js";
import { orderTrackingMail, mailTrackingText } from "../src/lib/order-tracking-mail.js";
import { sectionIsEnabled } from "../src/lib/page-sections.js";
import { orderProductName } from "../src/lib/product-options.js";
import { describeMailError } from "./mail-error.js";
import { safeMailTracking } from "./mail-tracking.js";
import { captureTemplate, recordTemplateUse, templateIdentity } from "./template-snapshot.js";
import { randomUUID } from "node:crypto";
import { validateMessage } from "./newsletter-content.js";
import { PAYMENT_LABELS, formatProductPrice, formatVnd } from "../src/lib/commerce.js";
import { ORDER_TOKENS } from "../src/lib/template-kinds.js";
import { renderOrderEmailHtml } from "../src/lib/mail-html.js";
import { REFUND_METHODS } from "../src/lib/order-summary.js";
import { reviewUrl } from "./reviews.js";
import { cartRestoreUrl, HOUR } from "./cart-reminders.js";
import { productVolumeOptions, selectedVolumeOption, volumePriceText } from "../src/lib/product-options.js";
import { parseVndPrice } from "../src/lib/commerce.js";
export { ORDER_TOKENS };
export const DEFAULT_ORDER_MESSAGE = {
  subject: "ORORA xác nhận đã tiếp nhận đơn hàng {{orderCode}}",
  text: "Chào {{customerName}},\n\nCảm ơn bạn đã tin chọn ORORA. Đơn hàng {{orderCode}} của bạn đã được hệ thống tiếp nhận thành công.\n\nTHÔNG TIN ĐƠN HÀNG\n- Sản phẩm: {{productName}}\n- Tổng số lượng: {{quantity}}\n- Tạm tính: {{subtotal}}\n- Phí giao hàng: {{shippingFee}}\n- Tổng thanh toán dự kiến: {{totalAmount}}\n- Thanh toán: {{paymentMethod}} ({{paymentStatus}})\n- Người nhận: {{customerName}} · {{phone}}\n- Địa chỉ giao hàng: {{address}}\n\n{{trackingInstructions}}\n\nBƯỚC TIẾP THEO\n- Đội ngũ ORORA sẽ liên hệ xác nhận đơn hàng, phí giao hàng và thời gian giao dự kiến.\n- Email này xác nhận đã tiếp nhận yêu cầu đặt hàng, chưa xác nhận thanh toán.\n- Nếu cần điều chỉnh thông tin hoặc hỗ trợ nhanh, bạn chỉ cần trả lời trực tiếp email này kèm mã đơn {{orderCode}}.\n\nTrân trọng,\nORORA Vietnam\nsales@ororavn.com",
};
export const validOrderEmail = (value) =>
  typeof value === "string" && value.length <= 254 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(value);
export function validateOrderTemplate(value) {
  const message = validateMessage(value);
  if (
    [...`${message.subject}\n${message.text}`.matchAll(/\{\{(\w+)\}\}/g)].some(
      (match) => !ORDER_TOKENS.includes(match[1]),
    )
  )
    throw new Error("invalid_order_token");
  return message;
}
export function renderOrderMessage(
  template,
  order,
  env = process.env,
  { bankInfo = null, trackingEnabled = true, reviewUrl: reviewLink = "", actionLabel = "" } = {},
) {
  const orderedAt = order.createdAt?.toDate?.() ?? order.createdAt;
  const orderedDate = orderedAt ? new Date(orderedAt) : null;
  const multiProductSummary =
    Array.isArray(order.items) && order.items.length > 1
      ? order.items.map((item) => `${orderProductName(item)} × ${item.quantity}`).join("; ")
      : orderProductName(order.product);
  const totalFormatted = order.totalAmount == null ? "ORORA sẽ xác nhận" : formatVnd(order.totalAmount);
  let origin = "https://ororavn.com";
  try {
    if (env?.NEWSLETTER_SITE_ORIGIN) origin = new URL(env.NEWSLETTER_SITE_ORIGIN).origin;
  } catch {
    /* fallback to default */
  }
  const tracking = orderTrackingMail(origin, order.code, trackingEnabled);
  const trackingUrl = tracking.url;
  const trackingCode = String(order.trackingCode || "").trim();
  const lastRefund = Array.isArray(order.refunds) && order.refunds.length ? order.refunds.at(-1) : null;
  const refundValues = {
    refundAmount: lastRefund ? formatVnd(lastRefund.amount) : "",
    refundMethod: lastRefund ? REFUND_METHODS[lastRefund.method] || "" : "",
    refundedTotal: Number.isSafeInteger(order.refundedAmount) ? formatVnd(order.refundedAmount) : "",
  };
  const values = {
    ...refundValues,
    reviewUrl: reviewLink,
    cartUrl: reviewLink,
    customerName: order.customer.name,
    orderCode: order.code,
    productName: multiProductSummary,
    variantLabel: order.product.variantLabel || "",
    quantity: order.quantity,
    subtotal: order.subtotal == null ? "ORORA sẽ báo giá" : formatVnd(order.subtotal),
    unitPrice:
      order.product.unitPrice == null
        ? formatProductPrice(order.product.priceText) || "ORORA sẽ báo giá"
        : formatVnd(order.product.unitPrice),
    shippingFee: order.shippingFee == null ? "ORORA sẽ xác nhận" : formatVnd(order.shippingFee),
    totalAmount: totalFormatted,
    total: totalFormatted,
    paymentMethod: order.totalAmount === 0 ? "Đơn 0 đ" : PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod,
    paymentStatus: order.totalAmount === 0 ? "Không cần thanh toán" : order.paymentStatus === "paid" ? "Đã thanh toán" : "Chưa thanh toán",
    address: order.customer.address,
    phone: order.customer.phone,
    email: order.customer.email,
    note: order.customer.note || "Không có",
    createdAt:
      orderedDate && Number.isFinite(orderedDate.getTime())
        ? orderedDate.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })
        : "Chưa lưu ngày đặt",
    trackingInstructions: tracking.instructions,
    trackingUrl,
    trackingCode,
  };
  const fill = (text, subject = false) =>
    text.replace(/\{\{(\w+)\}\}/g, (_, key) =>
      subject ? String(values[key] ?? "").replace(/[\r\n]/g, " ") : String(values[key] ?? ""),
    );
  let rawText = mailTrackingText(template.text, trackingEnabled);
  if (order.totalAmount === 0) rawText = rawText.replace("Email này xác nhận đã tiếp nhận yêu cầu đặt hàng, chưa xác nhận thanh toán.", "Đơn hàng này không cần thanh toán.");
  if (!trackingCode) {
    rawText = rawText
      .split(/\r?\n/)
      .filter((line) => !/^\s*(?:>\s*)?Mã vận đơn:\s*(?:==)?\{\{trackingCode\}\}(?:==)?\s*$/i.test(line))
      .join("\n");
  }
  const validated = validateMessage({ subject: fill(template.subject, true), text: fill(rawText) });
  const filledDesign =
    template.design && typeof template.design === "object"
      ? {
          ...template.design,
          ...(typeof template.design.heading === "string" && template.design.heading.includes("{{")
            ? { heading: fill(template.design.heading, true) }
            : {}),
        }
      : template.design;
  const html = renderOrderEmailHtml({
    design: filledDesign,
    subject: validated.subject,
    text: validated.text,
    order,
    siteOrigin: origin,
    bankInfo,
    contactEmail: env?.MS_SENDER_EMAIL || "sales@ororavn.com",
    trackingUrl,
    trackingEnabled,
    actionUrl: reviewLink,
    actionLabel,
  });
  return { ...validated, html };
}
export async function sendOrderConfirmation({
  db,
  orderId,
  sendMail,
  manual = false,
  requestId,
  confirmResend = false,
  recoverOnly = false,
  actor = "automatic",
  actorName = "",
  actorEmail = "",
  message: customMessage,
  templateRef,
  env = process.env,
}) {
  const orderRef = db.collection("orders").doc(orderId);
  const eventRef = orderRef
    .collection("mailEvents")
    .doc(manual ? `manual-${requestId || randomUUID()}` : "confirmation-auto");
  const paidPreset = findMailPreset("payment_confirmed");
  const claimed = await db.runTransaction(async (tx) => {
    const [order, event, template, paidTemplate] = await tx.getAll(
      orderRef,
      eventRef,
      db.collection("newsletterSettings").doc("orderConfirmation"),
      db.collection("newsletterTemplates").doc(paidPreset.id),
    );
    if (!order.exists) throw Object.assign(new Error("Không tìm thấy đơn hàng."), { status: 404 });

    const data = order.data();
    if (!validOrderEmail(data.customer?.email))
      throw Object.assign(new Error("Đơn này chưa có email người mua hợp lệ."), { status: 400 });
    let previous = data.confirmationMail?.state;
    const stamp = data.confirmationMail?.updatedAt;
    const timestamp = stamp?.toMillis?.() ?? (stamp ? new Date(stamp).getTime() : NaN);
    const stale =
      previous === "sending" && (!Number.isFinite(timestamp) || Date.now() - timestamp > 5 * 60 * 1000);
    if (stale) {
      const updatedAt = new Date();
      const oldId = data.confirmationMail?.eventId;
      if (oldId && /^(confirmation-auto|manual-[a-f0-9-]{36})$/i.test(oldId))
        tx.set(
          orderRef.collection("mailEvents").doc(oldId),
          {
            state: "unknown",
            errorCode: "mail_smtp_outcome_unknown",
            errorMessage: "Quá thời gian xử lý. Kiểm tra Microsoft trước khi gửi lại.",
            updatedAt,
          },
          { merge: true },
        );
      tx.set(
        orderRef,
        { confirmationMail: { ...data.confirmationMail, state: "unknown", updatedAt } },
        { merge: true },
      );
      return { expired: true };
    }
    if (recoverOnly) return { recoverySkipped: true };
    if (event.exists) return null;
    if (previous === "sending" || (previous === "unknown" && !(manual && confirmResend)))
      throw Object.assign(
        new Error(
          "Kết quả gửi trước chưa rõ hoặc đang xử lý. Kiểm tra thư đã gửi trên Microsoft trước khi gửi lại.",
        ),
        { status: 409 },
      );
    if (manual && previous === "accepted" && !confirmResend)
      throw Object.assign(new Error("Thư đã được Microsoft nhận. Cần xác nhận gửi lại để tránh gửi trùng."), {
        status: 409,
      });
    const home = (await tx.get(db.collection("settings").doc("home"))).data();
    const trackingEnabled = sectionIsEnabled(home, "ordertracking");
    const usePaidDefault = manual && !customMessage && data.paymentStatus === "paid";
    const bankInfo =
      !usePaidDefault && data.totalAmount !== 0 && data.paymentMethod === "bank_transfer"
        ? home?.productDetailStyles?.purchaseOptions
        : null;
    let message;
    let sourceTemplate;
    let templateError = false;
    try {
      sourceTemplate =
        manual && customMessage
          ? validateOrderTemplate(customMessage)
          : usePaidDefault
            ? validateOrderTemplate(paidTemplate.exists ? paidTemplate.data() : paidPreset)
            : template.exists
              ? validateOrderTemplate(template.data())
              : DEFAULT_ORDER_MESSAGE;
      message = renderOrderMessage(sourceTemplate, data, env, { bankInfo, trackingEnabled });
    } catch {
      message = { subject: "Không tạo được thư xác nhận đơn", text: "" };
      templateError = true;
    }
    const snapshot =
      manual && customMessage
        ? await captureTemplate(tx, db, templateRef, sourceTemplate || {}, ["private", "order_auto"])
        : usePaidDefault
          ? paidTemplate.exists
            ? {
                templateId: paidTemplate.id,
                templateName: paidTemplate.data()?.name || paidPreset.name,
                templateRevision: paidTemplate.data()?.revision || 1,
              }
            : { templateName: paidPreset.name }
          : template.exists
            ? templateIdentity(template.data())
            : {};
    const createdAt = new Date();
    tx.set(eventRef, {
      type: usePaidDefault ? "paymentConfirmed" : "orderConfirmation",
      recipient: data.customer.email,
      subject: message.subject,
      text: message.text,
      ...snapshot,
      templateName:
        snapshot.templateName ||
        (manual && customMessage ? "Nội dung soạn riêng cho đơn" : "Xác nhận đơn tự động"),
      state: templateError ? "failed" : "sending",
      errorCode: templateError ? "mail_template_invalid" : "",
      createdAt,
      updatedAt: createdAt,
      actor,
      actorName,
      actorEmail,
      manual,
      ...(sourceTemplate
        ? { templateSubject: sourceTemplate.subject, templateText: sourceTemplate.text }
        : {}),
    });
    tx.set(
      orderRef,
      {
        confirmationMail: {
          state: templateError ? "failed" : "sending",
          eventId: eventRef.id,
          updatedAt: createdAt,
        },
      },
      { merge: true },
    );
    const reviewRef = db.collection("orderMailReview").doc(orderId + "-" + eventRef.id);
    if (templateError)
      tx.set(reviewRef, reviewRecord("order", data.customer.email, "failed", {}, eventRef.path, data.code));
    return { recipient: data.customer.email, code: data.code, message, templateError, snapshot };
  });
  if (!claimed) return { duplicate: true };
  if (claimed.recoverySkipped)
    return { state: "unchanged", errorMessage: "Trạng thái đã thay đổi. Hãy xem lại kết quả trước khi gửi." };
  if (claimed.expired)
    return {
      state: "unknown",
      errorMessage:
        "Đã chuyển lần gửi bị gián đoạn sang Chưa rõ kết quả. Chưa gửi thêm email. Hãy kiểm tra Outlook trước khi xác nhận gửi lại.",
    };
  if (claimed.templateError) return { state: "failed" };
  let state = "accepted";
  let errorCode = "";
  let errorMessage = "";
  let tracking = {};
  try {
    if (typeof sendMail !== "function") throw new Error("mail_configuration_missing");
    const started = Date.now();
    try {
      tracking = safeMailTracking(await sendMail(claimed.recipient, claimed.message));
    } catch (error) {
      if (error.message !== "mail_smtp_connection_failed" || Date.now() - started > 10000) throw error;
      // A single proven pre-submission retry, leaving time for the final write.
      await new Promise((resolve) => setTimeout(resolve, 750));
      tracking = safeMailTracking(await sendMail(claimed.recipient, claimed.message));
    }
  } catch (error) {
    tracking = safeMailTracking(error.mailTracking);
    const known = [
      "mail_configuration_missing",
      "mail_transport_invalid",
      "mail_auth_failed",
      "mail_send_failed",
      "mail_smtp_auth_failed",
      "mail_smtp_connection_failed",
    ].includes(error.message);
    state = known ? "failed" : "unknown";
    ({ errorCode, errorMessage } = describeMailError(error));
  }
  const updatedAt = new Date();
  // An interrupted write is recovered conservatively on the next send request.
  await db.runTransaction(async (tx) => {
    const latest = await tx.get(orderRef);
    if (state === "accepted") await recordTemplateUse(tx, db, claimed.snapshot);
    tx.set(
      db.collection("orderMailReview").doc(orderId + "-" + eventRef.id),
      reviewRecord("order", claimed.recipient, state, tracking, eventRef.path, claimed.code),
    );
    tx.set(eventRef, { state, errorCode, errorMessage, ...tracking, updatedAt }, { merge: true });
    if (latest.data()?.confirmationMail?.eventId === eventRef.id)
      tx.set(orderRef, { confirmationMail: { state, eventId: eventRef.id, updatedAt } }, { merge: true });
  });
  return { state, ...(errorCode ? { errorCode, errorMessage } : {}) };
}

export async function deliverStatusMail({ db, orderRef, status, sendMail, env, eventId }) {
  const eventRef = orderRef.collection("mailEvents").doc(eventId || "status-" + status);
  const stage =
    status === "shipping"
      ? "shipping"
      : status === "cancelled"
        ? "cancelled"
        : status === "refunded"
          ? "refunded"
          : "delivered";
  const preset = findMailPreset(stage);
  const templateRef = db.collection("newsletterTemplates").doc(preset.id);
  const claim = await db.runTransaction(async (tx) => {
    const event = await tx.get(eventRef);
    if (event.data()?.state !== "queued") return null;
    const [order, saved, home] = await tx.getAll(
      orderRef,
      templateRef,
      db.collection("settings").doc("home"),
    );
    const template = saved.data() || preset;
    const data = order.data();
    const metadata = {
      templateName: template.name,
      templateSubject: template.subject,
      templateText: template.text,
      ...(saved.exists ? { templateId: saved.id, templateRevision: template.revision || 1 } : {}),
    };
    const message = renderOrderMessage(validateOrderTemplate(template), data, env, {
      trackingEnabled: sectionIsEnabled(home.data(), "ordertracking"),
      bankInfo: home.data()?.productDetailStyles?.purchaseOptions,
    });
    tx.set(
      eventRef,
      { ...metadata, state: "sending", subject: message.subject, text: message.text, updatedAt: new Date() },
      { merge: true },
    );
    return { message, recipient: data.customer.email, code: data.code, metadata };
  });
  if (!claim) return null;
  let state = "accepted";
  let tracking = {};
  let failure = {};
  try {
    if (!sendMail) throw new Error("mail_configuration_missing");
    tracking = safeMailTracking(await sendMail(claim.recipient, claim.message));
  } catch (error) {
    failure = describeMailError(error);
    tracking = safeMailTracking(error.mailTracking);
    state = [
      "mail_configuration_missing",
      "mail_transport_invalid",
      "mail_auth_failed",
      "mail_send_failed",
      "mail_smtp_auth_failed",
      "mail_smtp_connection_failed",
    ].includes(error.message)
      ? "failed"
      : "unknown";
  }
  await db.runTransaction(async (tx) => {
    if (state === "accepted") await recordTemplateUse(tx, db, claim.metadata);
    tx.set(eventRef, { state, ...failure, ...tracking, updatedAt: new Date() }, { merge: true });
    tx.set(
      db.collection("orderMailReview").doc(orderRef.id + "-" + eventRef.id),
      reviewRecord("order", claim.recipient, state, tracking, eventRef.path, claim.code),
    );
  });
  return state;
}

export async function sendPaymentConfirmedMail({ db, orderId, sendMail, env = process.env }) {
  const orderRef = db.collection("orders").doc(orderId);
  const eventRef = orderRef.collection("mailEvents").doc("confirmation-auto");
  const preset = findMailPreset("payment_confirmed");
  const templateRef = db.collection("newsletterTemplates").doc(preset.id);
  const claimed = await db.runTransaction(async (tx) => {
    const [order, event, saved, home] = await tx.getAll(
      orderRef,
      eventRef,
      templateRef,
      db.collection("settings").doc("home"),
    );
    if (!order.exists || event.exists) return null;
    const data = order.data();
    if (!validOrderEmail(data.customer?.email)) return null;
    const template = saved.exists ? saved.data() : preset;
    const metadata = {
      templateName: template.name || preset.name,
      templateSubject: template.subject,
      templateText: template.text,
      ...(saved.exists ? { templateId: saved.id, templateRevision: template.revision || 1 } : {}),
    };
    const message = renderOrderMessage(validateOrderTemplate(template), data, env, {
      trackingEnabled: sectionIsEnabled(home.data(), "ordertracking"),
      bankInfo: null,
    });
    const createdAt = new Date();
    tx.set(eventRef, {
      type: "paymentConfirmed",
      recipient: data.customer.email,
      subject: message.subject,
      text: message.text,
      ...metadata,
      state: "sending",
      createdAt,
      updatedAt: createdAt,
      actor: "automatic",
      manual: false,
    });
    tx.set(
      orderRef,
      { confirmationMail: { state: "sending", eventId: eventRef.id, updatedAt: createdAt } },
      { merge: true },
    );
    return { recipient: data.customer.email, code: data.code, message, metadata };
  });
  if (!claimed) return { duplicate: true };
  let state = "accepted";
  let tracking = {};
  let failure = {};
  try {
    if (typeof sendMail !== "function") throw new Error("mail_configuration_missing");
    tracking = safeMailTracking(await sendMail(claimed.recipient, claimed.message));
  } catch (error) {
    failure = describeMailError(error);
    tracking = safeMailTracking(error.mailTracking);
    state = [
      "mail_configuration_missing",
      "mail_transport_invalid",
      "mail_auth_failed",
      "mail_send_failed",
      "mail_smtp_auth_failed",
      "mail_smtp_connection_failed",
    ].includes(error.message)
      ? "failed"
      : "unknown";
  }
  const updatedAt = new Date();
  await db.runTransaction(async (tx) => {
    if (state === "accepted") await recordTemplateUse(tx, db, claimed.metadata);
    tx.set(eventRef, { state, ...failure, ...tracking, updatedAt }, { merge: true });
    tx.set(orderRef, { confirmationMail: { state, eventId: eventRef.id, updatedAt } }, { merge: true });
    tx.set(
      db.collection("orderMailReview").doc(orderId + "-" + eventRef.id),
      reviewRecord("order", claimed.recipient, state, tracking, eventRef.path, claimed.code),
    );
  });
  return { state };
}

export async function sendPaymentReminderMail({ db, orderId, sendMail, env = process.env, now = Date.now }) {
  const orderRef = db.collection("orders").doc(orderId);
  const eventRef = orderRef.collection("mailEvents").doc("payment-reminder");
  const preset = findMailPreset("payment_reminder");
  const templateRef = db.collection("newsletterTemplates").doc(preset.id);
  const claimed = await db.runTransaction(async (tx) => {
    const [order, event, saved, home] = await tx.getAll(
      orderRef,
      eventRef,
      templateRef,
      db.collection("settings").doc("home"),
    );
    if (!order.exists || event.exists) return null;
    const data = order.data();
    if (!canRemind(data, unpaidOrderSettings(home.data()), now())) return null;
    if (!validOrderEmail(data.customer?.email)) return null;
    const template = saved.exists ? saved.data() : preset;
    const metadata = {
      templateName: template.name || preset.name,
      templateSubject: template.subject,
      templateText: template.text,
      ...(saved.exists ? { templateId: saved.id, templateRevision: template.revision || 1 } : {}),
    };
    const message = renderOrderMessage(validateOrderTemplate(template), data, env, {
      trackingEnabled: sectionIsEnabled(home.data(), "ordertracking"),
      bankInfo: home.data()?.productDetailStyles?.purchaseOptions || null,
    });
    const createdAt = new Date();
    tx.set(eventRef, {
      type: "paymentReminder",
      recipient: data.customer.email,
      subject: message.subject,
      text: message.text,
      ...metadata,
      state: "sending",
      createdAt,
      updatedAt: createdAt,
      actor: "automatic",
      manual: false,
    });
    tx.set(orderRef, { paymentReminderSentAt: createdAt }, { merge: true });
    return { recipient: data.customer.email, code: data.code, message, metadata };
  });
  return deliverOrderEvent({ claimed, db, eventRef, orderId, sendMail });
}

// Mời khách đánh giá sau khi đơn hoàn tất. Gửi tối đa một lần mỗi đơn.
export async function sendReviewInviteMail({ db, orderId, sendMail, env = process.env }) {
  const orderRef = db.collection("orders").doc(orderId);
  const eventRef = orderRef.collection("mailEvents").doc("review-invite");
  const preset = findMailPreset("review_invite");
  const templateRef = db.collection("newsletterTemplates").doc(preset.id);
  let origin = "https://ororavn.com";
  try {
    if (env?.NEWSLETTER_SITE_ORIGIN) origin = new URL(env.NEWSLETTER_SITE_ORIGIN).origin;
  } catch {
    /* default */
  }
  const claimed = await db.runTransaction(async (tx) => {
    const [order, event, saved, home] = await tx.getAll(
      orderRef,
      eventRef,
      templateRef,
      db.collection("settings").doc("home"),
    );
    if (!order.exists || event.exists) return null;
    const data = order.data();
    if (data.status !== "completed" || data.reviewInvite?.sentAt || !validOrderEmail(data.customer?.email))
      return null;
    const template = saved.exists ? saved.data() : preset;
    const metadata = {
      templateName: template.name || preset.name,
      templateSubject: template.subject,
      templateText: template.text,
      ...(saved.exists ? { templateId: saved.id, templateRevision: template.revision || 1 } : {}),
    };
    const message = renderOrderMessage(validateOrderTemplate(template), data, env, {
      trackingEnabled: sectionIsEnabled(home.data(), "ordertracking"),
      reviewUrl: reviewUrl(origin, orderId, env),
    });
    const createdAt = new Date();
    tx.set(eventRef, {
      type: "reviewInvite",
      recipient: data.customer.email,
      subject: message.subject,
      text: message.text,
      ...metadata,
      state: "sending",
      createdAt,
      updatedAt: createdAt,
      actor: "automatic",
      manual: false,
    });
    tx.set(orderRef, { reviewInvite: { ...(data.reviewInvite || {}), sentAt: createdAt } }, { merge: true });
    return { recipient: data.customer.email, code: data.code, message, metadata };
  });
  return deliverOrderEvent({ claimed, db, eventRef, orderId, sendMail });
}

// Nhắc giỏ hàng bỏ dở: dựng "đơn nháp" từ sản phẩm hiện tại để hiện tên, ảnh, giá; gửi tối đa 1 lần.
export async function sendCartReminderMail({ db, draftId, sendMail, env = process.env, dueBefore = Infinity, expectedEmail, expectedRevision, clock = Date.now }) {
  const draftRef = db.collection("checkoutDrafts").doc(draftId);
  const preset = findMailPreset("cart_reminder");
  const templateRef = db.collection("newsletterTemplates").doc(preset.id);
  let origin = "https://ororavn.com";
  try {
    if (env?.NEWSLETTER_SITE_ORIGIN) origin = new URL(env.NEWSLETTER_SITE_ORIGIN).origin;
  } catch {
    /* default */
  }
  const claimed = await db.runTransaction(async (tx) => {
    const [draft, saved, orderSnapshot] = await tx.getAll(draftRef, templateRef, db.collection("orders").doc(draftId));
    if (!draft.exists || orderSnapshot.exists) return null;
    const data = draft.data();
    if ((expectedRevision !== undefined && expectedRevision !== (data.revision || 0)) || data.reminder?.sentAt || data.reminder?.skipped || data.convertedAt || !validOrderEmail(data.email) ||
        (expectedEmail && data.email !== expectedEmail) || millis(data.updatedAt) > dueBefore) return null;
    const productSnaps = await tx.getAll(
      ...data.items.map((item) => db.collection("products").doc(item.productId)),
    );
    const items = data.items.flatMap((item, index) => {
      const product = productSnaps[index];
      if (!product.exists || product.data().active === false) return [];
      const info = product.data();
      const variant = selectedVolumeOption(productVolumeOptions(info), item.variantId);
      if (item.variantId && variant?.id !== item.variantId) return [];
      const priceText = volumePriceText(info, variant);
      return [
        {
          id: product.id,
          name: String(info.name || ""),
          image: String(info.image || ""),
          priceText,
          unitPrice: parseVndPrice(priceText),
          quantity: item.quantity,
          ...(variant ? { variantId: variant.id, variantLabel: variant.label } : {}),
        },
      ];
    });
    if (!items.length) {
      tx.set(draftRef, { reminder: { skipped: "unavailable", at: new Date() } }, { merge: true });
      return null;
    }
    const subtotal = items.some((item) => item.unitPrice === null)
      ? null
      : items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const first = items[0];
    const order = {
      code: "",
      customer: { name: data.name || "bạn", email: data.email, phone: "", address: "" },
      items,
      product:
        items.length === 1
          ? first
          : { ...first, name: `${first.name} (+${items.length - 1} sản phẩm khác)`, unitPrice: null },
      quantity: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
      shippingFee: null,
      totalAmount: subtotal,
      paymentMethod: "",
      paymentStatus: "unpaid",
      status: "new",
    };
    const template = saved.exists ? saved.data() : preset;
    const message = renderOrderMessage(validateOrderTemplate(template), order, env, {
      trackingEnabled: false,
      reviewUrl: cartRestoreUrl(origin, items.map(item => ({ ...item, productId: item.id }))),
      actionLabel: "Hoàn tất đơn hàng",
    });
    const at = new Date(clock());
    // Different browser sessions can create separate drafts for the same cart.
    const mailbox = data.email.trim().toLowerCase().replace(/^([^@]+)@(gmail\.com|googlemail\.com)$/, (_, local) =>
      local.split("+")[0].replaceAll(".", "") + "@gmail.com");
    const basket = items.map(item => [item.id, item.variantId || ""]).sort();
    const lock = db.collection("cartReminderClaims").doc(sha256(JSON.stringify([mailbox, basket])));
    if (millis((await tx.get(lock)).data()?.claimedAt) > at.getTime() - 24 * HOUR) {
      tx.set(draftRef, { reminder: { skipped: "duplicate", at } }, { merge: true });
      return null;
    }
    tx.set(lock, { claimedAt: at, expiresAt: new Date(at.getTime() + 24 * HOUR) });
    const reminder = {
      sentAt: at,
      state: "sending",
      subject: message.subject,
      templateName: template.name || preset.name,
    };
    tx.set(draftRef, { reminder }, { merge: true });
    return { recipient: data.email, message, reminder };
  });
  if (!claimed) return { skipped: true };
  let state = "accepted";
  let failure = {};
  try {
    if (typeof sendMail !== "function") throw new Error("mail_configuration_missing");
    await sendMail(claimed.recipient, claimed.message);
  } catch (error) {
    failure = describeMailError(error);
    state = [
      "mail_configuration_missing",
      "mail_transport_invalid",
      "mail_auth_failed",
      "mail_send_failed",
      "mail_smtp_auth_failed",
      "mail_smtp_connection_failed",
    ].includes(error.message)
      ? "failed"
      : "unknown";
  }
  await draftRef.set(
    { reminder: { ...claimed.reminder, state, ...failure, updatedAt: new Date() } },
    { merge: true },
  );
  return { state };
}
async function deliverOrderEvent({ claimed, db, eventRef, orderId, sendMail }) {
  if (!claimed) return { skipped: true };
  let state = "accepted";
  let tracking = {};
  let failure = {};
  try {
    if (typeof sendMail !== "function") throw new Error("mail_configuration_missing");
    tracking = safeMailTracking(await sendMail(claimed.recipient, claimed.message));
  } catch (error) {
    failure = describeMailError(error);
    tracking = safeMailTracking(error.mailTracking);
    state = [
      "mail_configuration_missing",
      "mail_transport_invalid",
      "mail_auth_failed",
      "mail_send_failed",
      "mail_smtp_auth_failed",
      "mail_smtp_connection_failed",
    ].includes(error.message)
      ? "failed"
      : "unknown";
  }
  const updatedAt = new Date();
  await db.runTransaction(async (tx) => {
    if (state === "accepted") await recordTemplateUse(tx, db, claimed.metadata);
    tx.set(eventRef, { state, ...failure, ...tracking, updatedAt }, { merge: true });
    tx.set(
      db.collection("orderMailReview").doc(orderId + "-" + eventRef.id),
      reviewRecord("order", claimed.recipient, state, tracking, eventRef.path, claimed.code),
    );
  });
  return { state };
}
