import { observeEntrance } from "./entrance";

export function startHomeAnimations(root) {
  if (!matchMedia("(min-width: 769px) and (pointer: fine)").matches) return () => {};
  const classic = root.ownerDocument.documentElement.dataset.ororaLayout === "classic";
  const distance = classic ? 42 : Number(getComputedStyle(root).getPropertyValue("--shop-entry-distance").trim() || 18);
  const collection = root.querySelector(".collection");
  const stop = collection && observeEntrance(collection, ".collection-header, .gallery-item, .collection-bottom", distance, true);
  return () => stop?.();
}
