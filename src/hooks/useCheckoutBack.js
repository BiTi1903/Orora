import { useEffect, useLayoutEffect, useRef } from "react";

// A same-URL entry makes Back act like the dialog's close button. Keep the
// router's key, state and scroll position untouched while the dialog is open.
export default function useCheckoutBack(active, onBack) {
  const handler = useRef(onBack);
  useLayoutEffect(() => { handler.current = onBack; });

  useEffect(() => {
    if (!active) return;
    const { history } = window;
    const url = location.href;
    const key = history.state?.key;
    const marker = crypto.randomUUID();
    let disposed = false;
    const push = () => history.pushState({ ...history.state, checkoutOverlay: marker }, "", url);
    const pop = (event) => {
      if (location.href !== url || event.state?.key !== key || event.state?.checkoutOverlay) return;
      event.stopImmediatePropagation();
      push();
      handler.current();
    };
    // Skip Strict Mode's short-lived first mount.
    queueMicrotask(() => {
      if (disposed || location.href !== url) return;
      push();
      window.addEventListener("popstate", pop, true);
    });
    return () => {
      disposed = true;
      window.removeEventListener("popstate", pop, true);
      if (history.state?.checkoutOverlay !== marker) return;
      const consume = event => {
        if (location.href === url && event.state?.key === key) event.stopImmediatePropagation();
      };
      window.addEventListener("popstate", consume, { capture: true, once: true });
      history.back();
    };
  }, [active]);
}
