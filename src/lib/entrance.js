// Observe late-mounted cards as well as the initial list. Never hide elements waiting for JS.
export function observeEntrance(root, selector, distance, skipVisible = false) {
  if (!window.IntersectionObserver || !Element.prototype.animate) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced.matches) return;
  const seen = new WeakSet();
  const animations = new Map();
  const initial = new WeakSet();
  const observer = new IntersectionObserver(entries => {
    let stagger = 0;
    for (const entry of entries) {
      const node = entry.target;
      const alreadyVisible = initial.delete(node);
      if (!entry.isIntersecting) continue;
      observer.unobserve(node);
      if (!node.isConnected || node.contains(document.activeElement)) continue;
      if (alreadyVisible || (skipVisible && entry.boundingClientRect.top < 0)) continue;
      const animation = node.animate([
        { translate: `0 ${distance}px`, opacity: .35 },
        { translate: "0 0", opacity: 1 }
      ], { duration: 420, delay: Math.min(stagger++ * 55, 165), fill: "backwards", easing: "ease-out" });
      animations.set(node, animation);
      animation.onfinish = () => animations.delete(node);
    }
  });
  const observe = node => {
    if (seen.has(node)) return;
    seen.add(node);
    observer.observe(node);
  };
  root.querySelectorAll(selector).forEach(node => {
    if (skipVisible) initial.add(node);
    observe(node);
  });
  const mutations = new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches(selector)) observe(node);
        node.querySelectorAll(selector).forEach(observe);
      }
    }
  });
  mutations.observe(root, { childList: true, subtree: true });
  const onFocus = event => {
    const node = event.target.closest(selector);
    if (node) {
      observer.unobserve(node);
      animations.get(node)?.cancel();
      animations.delete(node);
    }
  };
  function stop() {
    mutations.disconnect();
    observer.disconnect();
    animations.forEach(animation => animation.cancel());
    animations.clear();
    root.removeEventListener("focusin", onFocus);
    reduced.removeEventListener("change", stop);
  }
  root.addEventListener("focusin", onFocus);
  reduced.addEventListener("change", stop);
  return stop;
}
