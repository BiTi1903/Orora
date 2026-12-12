import { sectionLink, sectionLocation } from "../lib/storefront-paths";
import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Router, UNSAFE_createBrowserHistory as createBrowserHistory } from "react-router-dom";
import { getLocale, setLocale } from "../lib/i18n";
import { localeBase, localeFromPath, localizedPath } from "../lib/locale-path";

const history = createBrowserHistory({ v5Compat: true });
function syncLanguage(location) {
  if (!/^\/admin(?:\/|$)/.test(location.pathname)) setLocale(localeFromPath(location.pathname));
}
// Returning visitors entering the homepage keep their saved language.
const initial = history.location;
// Preserve the server's 404 when a category URL would otherwise open the shop.
const missingPath = document.body.hasAttribute("data-not-found") ? initial.pathname : null;
const resolveLocation = location => location.pathname === missingPath ? location : sectionLocation(location);
if (initial.pathname === "/" && getLocale() !== "vi") {
  history.replace({ pathname: localizedPath("/", getLocale()), search: initial.search, hash: initial.hash }, initial.state);
}
if (/^\/(en|jp)\/admin(?:\/|$)/.test(initial.pathname)) {
  history.replace({ ...initial, pathname: localizedPath(initial.pathname, "vi") }, initial.state);
}
const oldUrl = location.pathname + location.search + location.hash;
const cleanUrl = sectionLink(oldUrl);
if (cleanUrl !== oldUrl) history.replace(cleanUrl, history.location.state);
syncLanguage(history.location);

const isAdminPath = (pathname) => /^\/admin(?:\/|$)/.test(pathname);
// Chuyển trang mượt (Admin › Chuyển trang): chỉ khi đổi trang thật, ngoài Admin, trình duyệt hỗ trợ
// View Transitions, không bật giảm chuyển động. Vuốt lùi trên điện thoại đã có hiệu ứng riêng nên bỏ qua.
function pageTransitionAllowed(previous, next, action) {
  if (typeof document === "undefined" || typeof document.startViewTransition !== "function") return false;
  if (!document.documentElement.hasAttribute("data-page-transition")) return false;
  if (previous.pathname === next.pathname || isAdminPath(previous.pathname) || isAdminPath(next.pathname)) return false;
  if (document.visibilityState !== "visible" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return !(action === "POP" && window.matchMedia("(hover: none)").matches);
}

export default function StorefrontRouter({ children }) {
  const [route, setRoute] = useState(() => ({ location: history.location, action: history.action }));
  const latest = useRef(route);
  useLayoutEffect(() => {
    let sequence = 0;
    const stop = history.listen(next => {
      syncLanguage(next.location);
      const previous = latest.current.location;
      latest.current = next;
      if (pageTransitionAllowed(resolveLocation(previous), resolveLocation(next.location), next.action)) {
        const root = document.documentElement, token = ++sequence;
        root.setAttribute("data-page-transitioning", next.action === "POP" ? "back" : "forward");
        const clear = () => { if (token === sequence) root.removeAttribute("data-page-transitioning"); };
        try {
          // Luôn hiện trang mới nhất (bấm nhanh nhiều link liên tiếp không quay về trang cũ).
          document.startViewTransition(() => flushSync(() => setRoute(latest.current))).finished.catch(() => {}).finally(clear);
          return;
        } catch { clear(); }
      }
      setRoute(next);
    });
    function changeLanguage({ detail }) {
      const { pathname, search, hash, state } = history.location;
      if (localeFromPath(pathname) === detail) return;
      history.push({ pathname: localizedPath(pathname, detail), search, hash }, state);
    }
    window.addEventListener("orora-locale-change", changeLanguage);
    return () => {
      stop();
      window.removeEventListener("orora-locale-change", changeLanguage);
    };
  }, []);
  return <Router basename={localeBase(localeFromPath(route.location.pathname)) || "/"}
    location={resolveLocation(route.location)} navigationType={route.action} navigator={history}>{children}</Router>;
}
