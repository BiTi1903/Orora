// React 19 callback ref. One observer for all mounted buttons, including
// carousel clones and fixed buttons rendered through a portal.
let observer;
export function watchShimmer(button) {
  if (!button || typeof IntersectionObserver === "undefined") return;
  observer ??= new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      target.toggleAttribute("data-shimmer-hidden", !isIntersecting);
    }
  });
  observer.observe(button);
  return () => observer.unobserve(button);
}
