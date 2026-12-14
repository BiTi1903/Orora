import { normalizePackingSlip } from "../src/lib/packing-slip.js";
import { millis } from "./values.js";

const BATCH = 10;

// One dispatch per order, even when several tills poll at the same time.
// This is a hand-off to the browser, not confirmation from a physical printer.
export async function claimPackingSlips(db, since, uid, now) {
  if (!Number.isSafeInteger(since) || since <= 0 || since > now + 60000) {
    throw Object.assign(new Error("Mốc bắt đầu in không hợp lệ."), { status: 400 });
  }
  const pending = db.collection("orders").where("slipReadyAt", ">", new Date(since))
    .orderBy("slipReadyAt", "asc").limit(BATCH);
  return db.runTransaction(async tx => {
    const page = await tx.get(pending);
    if (!page.docs.length) return { orders: [], more: false };
    const settings = normalizePackingSlip((await tx.get(db.doc("settings/packingSlip"))).data());
    const orders = [];
    for (const doc of page.docs) {
      const data = doc.data();
      const eligible = !data.slipDispatchedAt && ["new", "confirmed"].includes(data.status)
        && !data.paymentReview && !data.refundedAmount && data.inventory?.state !== "pending_stock"
        && (data.paymentStatus === "paid" || (data.paymentMethod === "cod" && data.paymentStatus === "unpaid"));
      tx.update(doc.ref, { slipReadyAt: null, ...(eligible ? { slipDispatchedAt: new Date(now), slipDispatchedBy: uid } : {}) });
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
    return { orders, settings, more: page.docs.length === BATCH };
  });
}
