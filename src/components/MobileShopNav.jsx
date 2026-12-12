import { sectionLink } from "../lib/storefront-paths";
import { navigationLabel, useStorefrontTranslate } from "../lib/i18n";
import RollingCount from "./RollingCount";
import useMobileSafari from "../hooks/useMobileSafari";
import { useEffect, useState, useLayoutEffect, useRef, useId } from "react";
import { Link, useLocation } from "react-router-dom";
import useSafariToolbar from "../hooks/useSafariToolbar";
import useHomeContent from "../hooks/useHomeContent";
import { sectionIsEnabled } from "../lib/page-sections";
import { mobileNavSettings, mobileNavTheme, mobileNavItems } from "../lib/mobile-shop-nav";
import { CART_STORAGE_KEY, readCartRows } from "../lib/cart-copy";
import { toCss } from "../lib/typography";
import { useLocale } from "../lib/i18n";
import "../styles/mobile-shop-nav.css";
function Icon({ kind }) {
  const paths = {
    home: "m3 10 9-7 9 7v11h-6v-7H9v7H3Z",
    story: "M12 5C8 2 4 3 2 4v16c3-2 7-2 10 0 3-2 7-2 10 0V4c-2-1-6-2-10 1Zm0 0v15",
    products: "M5 7h14l1 14H4ZM8 8V6a4 4 0 0 1 8 0v2",
    email: "M3 5h18v14H3ZM3 5l9 7 9-7",
    heart: "M12 21 3 12C-3 3 9 0 12 7c3-7 15-4 9 5Z",
    star: "m12 2 3 6 7 1-5 5 1 8-6-4-6 4 1-8-5-5 7-1Z",
    link: "m9 15 6-6M8 17l-2 2a4 4 0 0 1-5-5l5-5M16 7l2-2a4 4 0 0 1 5 5l-5 5",
    tracking: "M6 3h12v18l-3-2-3 2-3-2-3 2ZM9 8h6M9 12h6",
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[kind]} />
    </svg>
  );
}
export default function MobileShopNav({ preview = false, previewData }) {
  const locale = useLocale();
  const tr = useStorefrontTranslate({ preview });
  const live = useHomeContent(),
    home = preview && previewData ? previewData : live;
  const s = mobileNavSettings(home.navStyles?.mobile),
    location = useLocation();
  const safari = useMobileSafari(),
    navId = useId();
  const [cartCount, setCartCount] = useState(() => readCartRows().reduce((n, r) => n + r.quantity, 0));
  useEffect(() => {
    const update = (e) => setCartCount(Number(e.detail) || 0);
    const sync = (e) => {
      if (e.key === CART_STORAGE_KEY) setCartCount(readCartRows().reduce((n, r) => n + r.quantity, 0));
    };
    window.addEventListener("orora-cart-count", update);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("orora-cart-count", update);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const nav = useRef(null),
    gesture = useRef(null),
    suppressClick = useRef(0);
  const items = mobileNavItems(s)
    .filter(
      (item) =>
        preview || sectionIsEnabled(home, "ordertracking") || !item.to?.startsWith("/tra-cuu-don-hang"),
    )
    .map((item) => ({ ...item, label: preview ? item.label : navigationLabel(item.label, locale) }));
  if (home.navStyles?.cart?.enabled !== false)
    items.push({
      id: "cart",
      icon: "products",
      to: "",
      label: tr(home.navStyles?.cart?.copy?.label || "Giỏ hàng"),
    });
  const [passedTicker, setPassedTicker] = useState(false);
  const [mobile, setMobile] = useState(() => window.matchMedia("(max-width:768px)").matches);
  useEffect(() => {
    const media = window.matchMedia("(max-width:768px)");
    const update = () => setMobile(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const gated =
    mobile &&
    s.enabled !== false &&
    !safari &&
    !preview &&
    location.pathname === "/" &&
    s.afterTicker !== false;
  const safariToolbar = useSafariToolbar(preview);
  const waiting = (gated && !passedTicker) || safariToolbar;
  const enabled =
    s.enabled !== false &&
    sectionIsEnabled(home, "navbar") &&
    !location.pathname.startsWith("/admin") &&
    (!home.loading || home.shellReady) &&
    items.length > 0;
  useLayoutEffect(() => {
    if (preview) return;
    const root = document.documentElement,
      media = window.matchMedia("(max-width: 768px)"),
      previous = root.style.getPropertyValue("--mobile-shop-nav-height");
    const update = () => {
      root.classList.toggle("has-mobile-shop-nav", Boolean(enabled && media.matches));
      root.style.setProperty(
        "--mobile-shop-nav-height",
        `${nav.current?.getBoundingClientRect().height || s.height}px`,
      );
    };
    update();
    const observer = new ResizeObserver(update);
    if (nav.current) observer.observe(nav.current);
    media.addEventListener("change", update);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", update);
      root.classList.remove("has-mobile-shop-nav");
      if (previous) root.style.setProperty("--mobile-shop-nav-height", previous);
      else root.style.removeProperty("--mobile-shop-nav-height");
    };
  }, [enabled, s.height, preview]);
  const signature = JSON.stringify(items);
  const [scrollActive, setScrollActive] = useState(null);
  const scrollLockUntil = useRef(0);
  const isHomePage = mobile && s.enabled !== false && !preview && location.pathname === "/";
  useEffect(() => {
    if (!isHomePage || !enabled) return;
    const links = items.filter(
      (item) => item.id !== "cart" && item.to.startsWith("/#") && item.to.length > 2,
    );
    let frame = 0,
      layoutDirty = true,
      boundaryEnd = null,
      threshold = 0;
    let positions = [],
      scrolled = false;
    const sizes = new ResizeObserver(refresh);
    const main = document.querySelector("main") || document.body;
    function measure() {
      frame = 0;
      const y = window.scrollY;
      if (layoutDirty) {
        layoutDirty = false;
        const boundary = main.querySelector(".marquee") || main.querySelector(".hero");
        boundaryEnd = boundary ? boundary.getBoundingClientRect().bottom + y : null;
        threshold =
          window.innerHeight -
          (nav.current?.offsetHeight || s.height) -
          Math.max(0, Math.min(48, Number(s.revealGap ?? 12)));
        positions = links
          .flatMap((item) => {
            const el = document.getElementById(item.to.slice(2));
            return el ? [{ to: item.to, top: el.getBoundingClientRect().top + y }] : [];
          })
          .sort((a, b) => a.top - b.top);
        sizes.observe(main);
        for (const child of main.children) sizes.observe(child);
        if (boundary) sizes.observe(boundary);
        if (nav.current) sizes.observe(nav.current);
      }
      if (gated)
        setPassedTicker(y > 8 && (boundaryEnd === null ? !home.loading : boundaryEnd - y <= threshold));
      if (Date.now() < scrollLockUntil.current || (!scrolled && !y && location.hash)) return;
      let to = "/";
      if (y >= 100)
        for (const entry of positions) {
          if (entry.top > y + window.innerHeight * 0.4) break;
          to = entry.to;
        }
      setScrollActive((previous) =>
        previous?.key === location.key && previous.to === to ? previous : { key: location.key, to },
      );
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure);
    }
    function refresh() {
      layoutDirty = true;
      schedule();
    }
    function onScroll() {
      scrolled = true;
      schedule();
    }
    const structure = new MutationObserver(refresh);
    structure.observe(main, { childList: true });
    schedule();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", refresh);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      structure.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", refresh);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isHomePage,
    enabled,
    gated,
    signature,
    location.key,
    location.hash,
    home.loading,
    s.height,
    s.revealGap,
  ]);
  const scrollActiveTo = scrollActive?.key === location.key ? scrollActive.to : null;
  const activeTo = isHomePage
    ? (scrollActiveTo ?? location.pathname + location.hash)
    : location.pathname + location.hash;
  useLayoutEffect(() => {
    const bar = nav.current;
    if (!bar) return;
    const place = () => {
      if (gesture.current?.moved) return;
      const link = bar.querySelector('[aria-current="page"]');
      if (!link) {
        bar.style.setProperty("--lens-opacity", "0");
        return;
      }
      bar.style.setProperty("--lens-opacity", "1");
      bar.style.setProperty("--lens-x", `${link.offsetLeft}px`);
      bar.style.setProperty("--lens-width", `${link.offsetWidth}px`);
      bar.style.setProperty("--lens-y", `${link.offsetTop}px`);
      bar.style.setProperty("--lens-height", `${link.offsetHeight}px`);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(bar);
    return () => observer.disconnect();
  }, [activeTo, signature, enabled]);
  const reset = (target) => {
    cancelAnimationFrame(gesture.current?.frame);
    gesture.current = null;
    const bar = nav.current;
    if (!bar) return;
    bar.classList.remove("is-sliding");
    ["--lens-stretch", "--lens-squash", "--lens-radius-left", "--lens-radius-right"].forEach((key) =>
      bar.style.removeProperty(key),
    );
    bar.querySelectorAll("a,button").forEach((link) => {
      ["--icon-scale", "--icon-lift", "--icon-shift", "--icon-glow"].forEach((key) =>
        link.style.removeProperty(key),
      );
      link.removeAttribute("data-glass-hover");
    });
    const link = target?.nodeType === 1 ? target : bar.querySelector('[aria-current="page"]');
    bar.style.setProperty("--lens-opacity", link ? "1" : "0");
    if (link) {
      bar.style.setProperty("--lens-x", `${link.offsetLeft}px`);
      bar.style.setProperty("--lens-width", `${link.offsetWidth}px`);
      bar.style.setProperty("--lens-y", `${link.offsetTop}px`);
      bar.style.setProperty("--lens-height", `${link.offsetHeight}px`);
    }
  };
  useEffect(() => () => cancelAnimationFrame(gesture.current?.frame), []);
  const pointerDown = (e) => {
    if (s.swipe === false || e.button !== 0 || !e.isPrimary) return;
    suppressClick.current = 0;
    const bar = nav.current,
      bounds = bar.getBoundingClientRect();
    gesture.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      lastX: e.clientX,
      direction: 1,
      moved: false,
      left: bounds.left,
      width: bar.clientWidth,
      links: [...bar.querySelectorAll("a,button")].map((link) => ({
        link,
        left: link.offsetLeft,
        width: link.offsetWidth,
      })),
    };
  };
  const paintDrag = (point) => {
    const g = gesture.current,
      bar = nav.current;
    if (!g || !bar) return;
    const dx = point.x - g.x,
      dy = point.y - g.y;
    if (!g.moved) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
        reset();
        return;
      }
      if (Math.abs(dx) < 8) return;
      g.moved = true;
      bar.setPointerCapture(g.id);
    }
    const first = g.links[0];
    if (!first) return;
    const width = first.width,
      strength = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : Math.max(0, Math.min(2, Number(s.liquidStretch ?? 1))),
      stretch = 1 + Math.min(Math.abs(dx) / Math.max(width, 1), 1) * 0.55 * strength,
      extra = (width * (stretch - 1)) / 2;
    const x = Math.max(
      first.left + extra,
      Math.min(g.width - width - first.left - extra, point.x - g.left - width / 2),
    );
    const delta = point.x - g.lastX;
    if (Math.abs(delta) > 0.5) g.direction = Math.sign(delta);
    g.lastX = point.x;
    bar.style.setProperty("--lens-stretch", String(stretch));
    bar.style.setProperty("--lens-squash", String(1 - (stretch - 1) * 0.2));
    bar.style.setProperty("--lens-radius-left", strength === 0 ? "26px" : g.direction > 0 ? "18px" : "32px");
    bar.style.setProperty("--lens-radius-right", strength === 0 ? "26px" : g.direction > 0 ? "32px" : "18px");
    g.links.forEach(({ link, left, width: linkWidth }) => {
      const center = left + linkWidth / 2,
        delta = point.x - g.left - center,
        influence =
          Math.max(0, 1 - Math.abs(delta) / (width * 0.85)) *
          Math.max(0, Math.min(2, Number(s.iconEffect ?? 1)));
      link.style.setProperty("--icon-scale", String(1 + influence * 0.22));
      link.style.setProperty("--icon-lift", `${-influence * 4}px`);
      link.style.setProperty("--icon-shift", `${delta * influence * 0.12}px`);
      link.style.setProperty("--icon-glow", String(influence * 0.4));
      if (influence > 0.5) link.setAttribute("data-glass-hover", "");
      else link.removeAttribute("data-glass-hover");
    });
    bar.classList.add("is-sliding");
    bar.style.setProperty("--lens-opacity", "1");
    bar.style.setProperty("--lens-width", `${width}px`);
    bar.style.setProperty("--lens-x", `${x}px`);
  };
  const pointerMove = (e) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    g.pending = { x: e.clientX, y: e.clientY };
    if (g.frame != null) return;
    g.frame = requestAnimationFrame(() => {
      g.frame = null;
      if (gesture.current === g) paintDrag(g.pending);
    });
  };
  const pointerUp = (e) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    cancelAnimationFrame(g.frame);
    paintDrag({ x: e.clientX, y: e.clientY });
    if (gesture.current !== g) return;
    const moved = g.moved,
      bar = nav.current,
      bounds = bar.getBoundingClientRect();
    let target = null;
    if (moved && e.clientY >= bounds.top - 30 && e.clientY <= bounds.bottom + 30) {
      const x = e.clientX - g.left;
      target = g.links.reduce(
        (best, row) =>
          Math.abs(row.left + row.width / 2 - x) < Math.abs(best.left + best.width / 2 - x) ? row : best,
        g.links[0],
      )?.link;
    }
    reset(target);
    if (moved) {
      e.preventDefault();
      target?.click();
      suppressClick.current = Date.now() + 400;
    }
  };
  if (!enabled && !preview) return null;
  if (s.enabled === false || !items.length) return null;
  return (
    <div className="mobile-shop-nav-shell">
      <nav
        id={navId}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerCancel={reset}
        onClickCapture={(e) => {
          if (e.nativeEvent.isTrusted && e.detail !== 0 && Date.now() < suppressClick.current) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        ref={nav}
        className={`mobile-shop-nav${preview ? " is-preview" : ""}${waiting ? " is-waiting" : ""}`}
        inert={waiting}
        aria-hidden={waiting || undefined}
        aria-label={s.title}
        style={{ ...mobileNavTheme(s), gridTemplateColumns: `repeat(${items.length},minmax(0,1fr))` }}
      >
        <span className="mobile-nav-lens" aria-hidden="true" />
        {items.map((item) => {
          const internal = item.to.startsWith("/"),
            Tag = item.id === "cart" ? "button" : internal ? Link : "a";
          return (
            <Tag
              key={item.id}
              data-cart-target={item.id === "cart" ? "" : undefined}
              {...(item.id === "cart" ? { type: "button", "aria-haspopup": "dialog" } : internal ? { to: preview ? "#" : sectionLink(item.to) } : { href: preview ? "#" : item.to })}
              onClick={(event) => {
                if (preview) {
                  event.preventDefault();
                  return;
                }
                if (s.spin !== false && !window.matchMedia("(prefers-reduced-motion: reduce)").matches)
                  event.currentTarget
                    .querySelector("svg")
                    ?.animate(
                      [
                        { transform: "rotate(0deg) scale(1)" },
                        { transform: "rotate(180deg) scale(.8)", offset: 0.45 },
                        { transform: "rotate(360deg) scale(1)" },
                      ],
                      { duration: 460, easing: "cubic-bezier(.2,.8,.2,1)" },
                    );
                if (item.id === "cart") {
                  event.preventDefault();
                  window.dispatchEvent(
                    new CustomEvent("orora-cart-open", {
                      detail: { toggle: true, source: event.currentTarget.getBoundingClientRect().toJSON() },
                    }),
                  );
                  return;
                }
                if (isHomePage && (item.to === "/" || item.to.startsWith("/#"))) {
                  scrollLockUntil.current = Date.now() + 650;
                  setScrollActive({ key: location.key, to: item.to });
                }
                if (item.to === "/") window.scrollTo({ top: 0, left: 0, behavior: "instant" });
                if (internal && item.to.startsWith("/#") && location.pathname === "/")
                  document
                    .getElementById(item.to.slice(2))
                    ?.scrollIntoView({
                      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                        ? "instant"
                        : "smooth",
                    });
              }}
              aria-current={activeTo === item.to ? "page" : undefined}
            >
              <Icon kind={item.icon} />
              {item.id === "cart" && cartCount > 0 && (
                <sup className="cart-count">
                  <RollingCount value={cartCount} enabled={home.navStyles?.cart?.countRoll !== false} />
                </sup>
              )}
              <span style={toCss(s.textStyle)}>{item.label}</span>
            </Tag>
          );
        })}
      </nav>
    </div>
  );
}
