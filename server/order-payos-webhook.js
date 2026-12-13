// Webhook PayOS: xác minh chữ ký, ghi nhận thanh toán và chuyển trạng thái đơn.
import { sendPaymentConfirmedMail } from "./order-mail.js";
import { payosConfigured, verifyPayosSignature } from "./payos.js";
import { sha256 as hash } from "./values.js";
import { applyOrderTransition, readWebhookBody } from "./order-shared.js";

export async function handlePayosWebhook({ req, res, getDb, sendMail, notifyStore, env, now }) {
  if (!payosConfigured(env)) {
    return res.status(503).json({ error: -1, message: "PayOS not configured" });
  }
  const body = readWebhookBody(req, 16000);
  if (!verifyPayosSignature(body.data, body.signature, env.PAYOS_CHECKSUM_KEY)) {
    return res.status(401).json({ error: -1, message: "Invalid signature" });
  }
  if (body.code !== "00" || body.success === false || body.data?.code !== "00") {
    return res.status(200).json({ error: 0, message: "Ignored" });
  }
  const orderCode = Number(body.data.orderCode);
  if (!Number.isSafeInteger(orderCode) || orderCode <= 0) {
    return res.status(400).json({ error: -1, message: "Invalid orderCode" });
  }
  const db = await getDb();
  const orders = db.collection("orders");
  const found = await orders.where("payos.orderCode", "==", orderCode).limit(1).get();
  if (!found.docs?.length) {
    if (orderCode === 123) {
      return res.status(200).json({ error: 0, message: "Ok" });
    }
    return res.status(200).json({ error: 0, message: "Order not found" });
  }
  const orderDoc = found.docs[0];
  const ref = orders.doc(orderDoc.id);
  const paidAmount = Math.round(Number(body.data.amount) || 0);
  const outcome = await db.runTransaction(async (tx) => {
    const current = await tx.get(ref);
    if (!current.exists) return { status: "missing" };
    const cur = current.data();
    const reference = String(body.data.reference || "");
    const refunded = cur.paymentStatus === "refunded";
    if (refunded && reference && reference === cur.payos?.reference) return { status: "refunded" };
    const exception = refunded ? "after_refund"
      : cur.status === "cancelled" ? "cancelled"
      : cur.paymentStatus === "paid" ? "already_paid"
      : paidAmount < cur.totalAmount ? "underpaid" : "";
    if (exception) {
      if (exception === "already_paid" && reference && reference === cur.payos?.reference) return {status:exception};
      const eventRef = ref.collection("paymentExceptions").doc(hash(JSON.stringify([orderCode,reference,paidAmount,body.data.transactionDateTime || ""])));
      if (!(await tx.get(eventRef)).exists) {
        const event = {type:exception, amount:paidAmount, reference, at:new Date(now())};
        tx.set(eventRef,event);
        tx.set(ref,{payos:{...cur.payos,exception:event}}, {merge:true});
      }
      return {status:exception};
    }
    const paidAt = new Date(now());
    const nextPayos = {
      ...(cur.payos || {}),
      orderCode,
      status: "PAID",
      paidAmount,
      reference: String(body.data.reference || ""),
      transactionDateTime: String(body.data.transactionDateTime || ""),
      counterAccountBankName: String(body.data.counterAccountBankName || ""),
      counterAccountNumber: String(body.data.counterAccountNumber || ""),
      counterAccountName: String(body.data.counterAccountName || ""),
    };
    const paidPatch = { paymentStatus: "paid", paymentLinkState: "paid", paidAt, payos: nextPayos, updatedAt: paidAt };
    const { stockShortage } = await applyOrderTransition(tx, db, ref, cur, paidPatch, { uid: "payos", email: "payos@webhook" }, env, { deferStockShortage: true });
    if (stockShortage) {
      const event = { type: "inventory_shortage", amount: paidAmount, reference, at: paidAt, message: stockShortage };
      tx.set(ref.collection("paymentExceptions").doc(hash(JSON.stringify(["inventory_shortage", orderCode, reference]))), event);
      tx.set(ref, { payos: { ...nextPayos, exception: event } }, { merge: true });
    }
    return { status: "paid", code: cur.code, order: { ...cur, ...paidPatch }, stockShortage };
  });
  if (outcome.status === "paid") {
    if (sendMail) {
      try { await sendPaymentConfirmedMail({ db, orderId: orderDoc.id, sendMail, env }); }
      catch { console.error("PayOS payment confirmed; payment email processing did not finish"); }
    }
    if (notifyStore) {
      try { await notifyStore(ref, { code: outcome.code, order: outcome.order, event: "paid" }); }
      catch { console.error("PayOS payment confirmed; store notification did not finish"); }
    }
  }
  if (outcome.stockShortage) console.error("PayOS payment confirmed; stock deduction deferred for order", orderDoc.id);
  return res.status(200).json({ error: 0, message: "Ok", status: outcome.status });
}
