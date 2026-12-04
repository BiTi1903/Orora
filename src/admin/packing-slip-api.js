import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { normalizePackingSlip } from "../lib/packing-slip";

// SĐT và địa chỉ người gửi chỉ admin đọc được: lưu ở settings/packingSlip,
// không để trong settings/home (tài liệu công khai cho trang web).
const slipDoc = () => doc(db, "settings", "packingSlip");
export async function getPackingSlipSettings() {
  if (!db) return normalizePackingSlip();
  const snapshot = await getDoc(slipDoc());
  return normalizePackingSlip(snapshot.exists() ? snapshot.data() : null);
}
export async function savePackingSlipSettings(value) {
  if (!db) throw new Error("Firebase chưa được cấu hình.");
  const clean = normalizePackingSlip(value);
  await setDoc(slipDoc(), { ...clean, updatedAt: Date.now() });
  return clean;
}
