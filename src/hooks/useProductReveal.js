import { useLayoutEffect } from "react";
import { observeEntrance } from "../lib/entrance";

const targets = [
  ".product-back",
  ".product-information-nav", ".product-information-section",
  ".product-side-column > *",
].join(",");

// One queue for the whole detail page; never animate a parent and its children twice.
export default function useProductReveal(pageRef, product, preview) {
  useLayoutEffect(() => {
    const root = pageRef.current;
    if (!preview && root && product) return observeEntrance(root, targets, 14);
  }, [pageRef, product, preview]);
}
