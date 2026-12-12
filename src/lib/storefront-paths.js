import { localizedPath, localeFromPath } from "./locale-path.js";
import { productNameSlug } from "./product-identity.js";

const sections = new Map([
  ["shop", "/san-pham"], ["about", "/ve-orora"], ["contact", "/lien-he"],
  ["newsletter", "/nhan-uu-dai"], ["lookbook", "/lookbook"],
]);
const policies = new Set(["bao-mat", "cam-ket", "doi-tra", "thanh-toan", "lien-he"]);

// Build from Vietnamese source names before applying translations.
export function categoryPaths(items) {
  const used = new Set();
  return items.map(item => {
    const base = productNameSlug(item.slug || item.name) || "danh-muc";
    let key = base, n = 1;
    while (used.has(key)) key = base + "-" + ++n;
    used.add(key);
    return key;
  });
}

export function catalogPath(search = "") {
  const params = new URLSearchParams(search);
  const category = params.get("category");
  const slug = category && /^[a-z0-9-]+$/.test(category) ? category : "";
  if (slug) params.delete("category");
  return "/san-pham" + (slug ? "/" + slug : "") + (params.size ? "?" + params : "");
}

export function sectionLink(href) {
  if (!href || !/^(#|\/(?!\/))/.test(href) || !href.includes("#")) return href;
  const url = new URL(href, "https://ororavn.com/");
  const path = localizedPath(url.pathname, "vi");
  const id = url.hash.slice(1);
  const destination = path === "/" ? sections.get(id)
    : path === "/chinh-sach" && policies.has(id) ? "/chinh-sach/" + id : null;
  return destination ? localizedPath(destination, localeFromPath(url.pathname)) + url.search : href;
}

// Keep one home instance and its scroll state. Only the React view uses
// fragment IDs, while browser history and shared links use normal paths.
export function sectionLocation(location) {
  const locale = localeFromPath(location.pathname);
  const path = localizedPath(location.pathname, "vi").replace(/\/$/, "");
  const category = path.match(/^\/san-pham\/([a-z0-9-]+)$/)?.[1];
  const policy = path.startsWith("/chinh-sach/") && path.slice("/chinh-sach/".length);
  const policyId = policies.has(policy) && policy;
  const id = policyId || (category ? "shop" : [...sections].find(([, target]) => target === path)?.[0]);
  if (!id) return location;
  const params = new URLSearchParams(location.search);
  if (category) params.set("category", category);
  return {
    ...location, pathname: localizedPath(policyId ? "/chinh-sach" : "/", locale),
    search: category ? "?" + params : location.search, hash: "#" + id,
  };
}
