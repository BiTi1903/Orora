import { normalizePackingSlip } from "../src/lib/packing-slip.js";
import { randomUUID } from "node:crypto";
import { millis, isUuid } from "./values.js";

const BATCH = 10;

// One dispatch per order, even when several tills poll at the same time.
// This is a hand-off to the browser, not confirmation from a physical printer.
export async function claimPackingSlips(db, since, uid, now, claimId = randomUUID()) {
  if (!isUuid(claimId)) throw Object.assign(new Error("Mã phiên in không hợp lệ."), { status: 400 });
  if (!Number.isSafeInteger(since) || since <= 0 || since > now + 60000) {
    throw Object.assign(new Error("Mốc bắt đầu in không hợp lệ."), { status: 400 });
  }
  const pending = db.collection("orders").where("slipReadyAt", ">", new Date(since))
    .orderBy("slipReadyAt", "asc").limit(BATCH);
  return db.runTransaction(async tx => {
    // The browser retries the same claim after a lost response.
    const retry = await tx.get(db.collection("orders").where("slipClaimId", "==", claimId).limit(BATCH));
    const page = retry.docs.length ? retry : await tx.get(pending);
    if (!page.docs.length) return { orders: [], more: false };
    const settings = normalizePackingSlip((await tx.get(db.doc("settings/packingSlip"))).data());
    const orders = [];
    for (const doc of page.docs) {
      const data = doc.data();
      const eligible = (!data.slipClaimId || (data.slipClaimId === claimId && data.slipClaimedBy === uid)) && !data.slipDispatchedAt && ["new", "confirmed"].includes(data.status)
        && !data.paymentReview && !data.refundedAmount && data.inventory?.state !== "pending_stock"
        && (data.paymentStatus === "paid" || (data.totalAmount === 0 && data.paymentStatus === "not_required") || (data.paymentMethod === "cod" && data.paymentStatus === "unpaid"));
      if (!retry.docs.length) tx.update(doc.ref, { slipReadyAt: null, ...(eligible ? { slipClaimId: claimId, slipClaimedAt: new Date(now), slipClaimedBy: uid } : {}) });
      if (!eligible) continue;
      const { code, trackingCode, createdAt, customer = {}, product, items, quantity, gift,
        subtotal, discount, shippingFee, totalAmount, paymentMethod, paymentStatus } = data;
      orders.push({
        id: doc.id, code, trackingCode, createdAt: millis(createdAt), product, items, quantity,
        customer: { name: customer.name, phone: customer.phone, address: customer.address,
          ...(settings.showCustomerNote ? { note: customer.note } : {}) },
        subtotal, discount, shippingFee, totalAmount, paymentMethod, paymentStatus,
        ...(settings.showGift ? { gift } : {}),
        ...(settings.showInternalNote ? { internalNote: data.internalNote } : {}),
      });
    }
    return { orders, claimId, settings, more: page.docs.length === BATCH };
  });
}

export async function confirmPackingSlips(db, claimId, ids, uid, now) {
  if (!isUuid(claimId) || !Array.isArray(ids) || !ids.length || ids.length > BATCH || !ids.every(isUuid)) {
    throw Object.assign(new Error("Danh sách phiếu không hợp lệ."), { status: 400 });
  }
  return db.runTransaction(async tx => {
    const docs = await tx.getAll(...ids.map(id => db.collection("orders").doc(id)));
    for (const doc of docs) {
      const row = doc.data();
      if (row?.slipClaimId !== claimId) throw Object.assign(new Error("Phiếu đã thay đổi. Kiểm tra lại đơn hàng."), { status: 409 });
      if (!row.slipDispatchedAt) tx.update(doc.ref, { slipDispatchedAt: new Date(now), slipDispatchedBy: uid, slipConfirmed: true });
    }
    return { ok: true };
  });
}
