import { useLayoutEffect, useState } from "react";
import { Router, UNSAFE_createBrowserHistory as createBrowserHistory } from "react-router-dom";
import { getLocale, setLocale } from "../lib/i18n";
import { localeBase, localeFromPath, localizedPath } from "../lib/locale-path";

const history = createBrowserHistory({ v5Compat: true });
function syncLanguage(location) {
  if (!/^\/admin(?:\/|$)/.test(location.pathname)) setLocale(localeFromPath(location.pathname));
}
// Returning visitors entering the homepage keep their saved language.
const initial = history.location;
if (initial.pathname === "/" && getLocale() !== "vi") {
  history.replace({ pathname: localizedPath("/", getLocale()), search: initial.search, hash: initial.hash }, initial.state);
}
if (/^\/(en|jp)\/admin(?:\/|$)/.test(initial.pathname)) {
  history.replace({ ...initial, pathname: localizedPath(initial.pathname, "vi") }, initial.state);
}
syncLanguage(history.location);

export default function StorefrontRouter({ children }) {
  const [route, setRoute] = useState(() => ({ location: history.location, action: history.action }));
  useLayoutEffect(() => {
    const stop = history.listen(next => {
      syncLanguage(next.location);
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
    location={route.location} navigationType={route.action} navigator={history}>{children}</Router>;
}
