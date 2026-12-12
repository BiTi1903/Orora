import { findProductByRoute } from "./product-identity.js";
import { setPublicCatalogSource } from "./product-catalog-peek.js";

// The public HTTP catalog can render while the live settings SDK is loading.
let productCatalogCache = null;
setPublicCatalogSource(() => productCatalogCache?.products);
export function getPublicProducts() {
  if (productCatalogCache && Date.now() - productCatalogCache.at < 30_000) return productCatalogCache.promise;
  const entry = { at: Date.now() };
  const early = typeof window !== "undefined" ? window.__ororaCatalogPromise : null;
  if (early) window.__ororaCatalogPromise = null;
  const fetchFresh = () =>
    fetch("/api/storefront/catalog").then(async response=>{
      if(!response.ok)throw new Error("Chưa tải được danh mục sản phẩm.");
      const data=await response.json();
      if(!Array.isArray(data.products))throw new Error("Danh mục sản phẩm không hợp lệ.");
      return data.products;
    });
  entry.promise = (early ? Promise.resolve(early).then((list) => (Array.isArray(list) ? list : fetchFresh())) : fetchFresh())
    .then((list) => { entry.products = list; return list; })
    .catch((error) => { if (productCatalogCache === entry) productCatalogCache = null; throw error; });
  productCatalogCache = entry;
  return entry.promise;
}
export async function getProduct(identifier) {
  if (!identifier) return null;
  const products = await getPublicProducts();
  // Use the cached object so a legacy-to-canonical redirect does not replay page animations.
  const match = findProductByRoute(products, identifier);
  return match ? products.find((product) => product.id === match.id) : null;
}

export function invalidatePublicCatalog() {
  productCatalogCache = null;
}
