import { doc } from "firebase/firestore";
import { db } from "./firebase";

// The queue contains revision IDs only and uses an admin-only settings document.
export function queueTranslations(writer, ids) {
  const work = Object.fromEntries(ids.map(id => ["doc:" + id, crypto.randomUUID()]));
  writer.set(doc(db,"settings","translationQueue"), {work}, {merge:true});
}

export async function startTranslations() {
  try {
    const {orderRequest} = await import("../admin/order-api");
    return await orderRequest({}, {translations:1});
  } catch {
    // Already committed with the edit. The scheduled worker can resume it.
    return null;
  }
}
