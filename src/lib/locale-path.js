export function localeFromPath(pathname) {
  const segment = pathname.split("/")[1];
  return segment === "jp" ? "ja" : segment === "en" ? "en" : "vi";
}

export function localeBase(locale) {
  return locale === "ja" ? "/jp" : locale === "en" ? "/en" : "";
}

export function localizedPath(pathname, locale) {
  const path = pathname.replace(/^\/(en|jp)(?=\/|$)/, "") || "/";
  const base = localeBase(locale);
  return base && path === "/" ? base : base + path;
}
