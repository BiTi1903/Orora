import { createReadFlight } from "./read-flight.js";
import { nextProductSequence, productSlug } from "./product-identity.js";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  writeBatch,
  runTransaction,
  query, where, increment,
} from "firebase/firestore";

import { db } from "./firebase";
import {queueTranslations, startTranslations} from "./translation-queue";
import { invalidatePublicCatalog } from "./public-catalog.js";

const needDb = () => {
  if (!db) throw new Error("Firebase chưa được cấu hình.");
};

const productsRead = createReadFlight();
const homeRead = createReadFlight();

export function getProducts() {
  if (!db) return Promise.resolve([]);
  return productsRead.run(async () => {
    const snap = await getDocs(collection(db, "products"));

    return snap.docs
      .map((d) => ({ ...d.data(), id: d.id }))
      .sort((a, b) =>
        String(a.number || "").localeCompare(
          String(b.number || ""),
          undefined,
          { numeric: true }
        )
      );
  });
}

async function checkCategoryAssignment(transaction, categoryId) {
  if (!categoryId) return;
  const ref = doc(db, "settings", "productCategories");
  const snapshot = await transaction.get(ref);
  if (!snapshot.data()?.items?.some(item => item.id === categoryId)) {
    throw new Error("Danh mục đã bị xóa. Hãy chọn lại danh mục.");
  }
  // Serialize assignments with deletion, including products added after its query.
  transaction.set(ref, { assignmentVersion: increment(1) }, { merge: true });
}

export async function saveProduct(product, { create = false } = {}) {
  needDb();
  // Products loaded by an editor may predate a translator's latest manual changes.
  product = {...product};
  delete product.translationSheet;
  if (create) {
    const catalog = await getProducts();
    const counter = doc(db, "settings", "productSequence");
    const id = await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(counter);
      const number = nextProductSequence(catalog, snapshot.data()?.lastNumber);
      const id = String(number);
      const target = doc(db, "products", id);
      if ((await transaction.get(target)).exists()) throw new Error("Mã sản phẩm vừa được dùng. Tải lại danh sách rồi thử lại.");
      const record = { ...product, id, number: id.padStart(2, "0") };
      record.slug = productSlug(record, catalog);
      await checkCategoryAssignment(transaction, product.categoryId);
      transaction.set(target, record);
      queueTranslations(transaction, [id]);
      transaction.set(counter, { lastNumber: number }, { merge: true });
      return id;
    });
    startTranslations();
    productsRead.invalidate();
    invalidatePublicCatalog();
    return id;
  }
  const id = product.id;
  if (!id) throw new Error("Sản phẩm cần có mã dữ liệu.");
  await runTransaction(db, async transaction => {
    await checkCategoryAssignment(transaction, product.categoryId);
    transaction.set(doc(db, "products", id), { ...product, id }, { merge: true });
    queueTranslations(transaction, [id]);
  });
  startTranslations();
  productsRead.invalidate();
  invalidatePublicCatalog();
  return id;
}

export async function removeProduct(id) {
  needDb();

  await deleteDoc(doc(db, "products", id));
  productsRead.invalidate();
  invalidatePublicCatalog();
}

export function getHomeContent() {
  if (!db) return Promise.resolve(null);
  return homeRead.run(async () => {
    const snap = await getDoc(doc(db, "settings", "home"));
    return snap.exists() ? snap.data() : null;
  });
}

export async function saveHomeContent(content) {
  needDb();

  const patch = {...content};
  delete patch.translationSheet;
  const batch = writeBatch(db);
  batch.set(doc(db, "settings", "home"), patch, {merge:true});
  const hasCopy = Object.keys(patch).some(key=>!["shippingSettings","cartReminders","reviewInvites"].includes(key));
  if (hasCopy) queueTranslations(batch, ["home"]);
  await batch.commit();
  if (hasCopy) startTranslations();
  homeRead.invalidate();
}

export const explainError = (err) =>
  err?.code === "permission-denied"
    ? "Tài khoản này chưa có quyền ghi. Kiểm tra lại UID trong Firestore Rules."
    : err?.message || "Có lỗi xảy ra.";
export async function saveCategory({ id, name }) {
  needDb();
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 80) throw new Error("Tên danh mục cần từ 1 đến 80 ký tự.");
  const categoryId = id || crypto.randomUUID();
  await runTransaction(db, async (transaction) => {
    const ref = doc(db, "settings", "productCategories");
    const snapshot = await transaction.get(ref);
    const items = snapshot.data()?.items || [];
    if (items.some((item) => item.id !== categoryId && item.name.toLocaleLowerCase("vi") === trimmed.toLocaleLowerCase("vi"))) {
      throw new Error("Tên danh mục đã tồn tại.");
    }
    const category = { id: categoryId, name: trimmed };
    transaction.set(ref, { items: items.some((item) => item.id === categoryId)
      ? items.map((item) => item.id === categoryId ? category : item)
      : [...items, category] }, { merge: true });
    queueTranslations(transaction, ["categories"]);
  });
  startTranslations();
  return categoryId;
}

function categoryProducts(id) {
  return getDocs(query(collection(db, "products"), where("categoryId", "==", id)));
}

export async function categoryProductCount(id) {
  needDb();
  return (await categoryProducts(id)).size;
}

export async function deleteCategory(id, expectedCount) {
  needDb();
  if (!id || typeof id !== "string") throw new Error("Danh mục không hợp lệ.");
  await runTransaction(db, async (transaction) => {
    const ref = doc(db, "settings", "productCategories");
    const snapshot = await transaction.get(ref);
    const items = snapshot.data()?.items || [];
    const products = await categoryProducts(id);
    if (products.size !== expectedCount) throw new Error("Số sản phẩm vừa thay đổi. Vui lòng xác nhận lại.");
    if (products.size > 499) throw new Error("Hãy chuyển bớt sản phẩm sang danh mục khác trước khi xóa.");
    const snapshots = await Promise.all(products.docs.map(product => transaction.get(product.ref)));
    for (const product of snapshots) {
      if (product.data()?.categoryId === id) transaction.update(product.ref, { categoryId: "" });
    }
    transaction.set(ref, { items: items.filter((item) => item.id !== id) }, { merge: true });
  });
  productsRead.invalidate();
  invalidatePublicCatalog();
}

export async function setProductCategory(id, categoryId) {
  needDb();
  if (!id || typeof categoryId !== "string") throw new Error("Danh mục không hợp lệ.");
  await runTransaction(db, async transaction => {
    await checkCategoryAssignment(transaction, categoryId);
    transaction.update(doc(db, "products", id), { categoryId });
  });
  productsRead.invalidate();
  invalidatePublicCatalog();
}
