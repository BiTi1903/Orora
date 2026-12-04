import { useEffect, useRef } from "react";
import { toCss } from "../lib/typography";
import { useLocale, translatePhrase } from "../lib/i18n";
import { cursorLabelSettings, MAGNETIC_SELECTOR } from "../lib/pointer-effects";
import "../styles/page-motion.css";

const clamp = (value) => Math.max(-1, Math.min(1, value));

// Chỉ chạy trên máy tính có chuột, màn rộng hơn 768px, không bật giảm chuyển động.
// Một vòng requestAnimationFrame dùng chung, tự dừng khi không còn chuyển động.
export default function PointerEffects({ settings = {} }) {
  const locale = useLocale();
  const labelRef = useRef(null);
  const options = cursorLabelSettings(settings);
  const { label: labelOn, magnetic: magneticOn, strength } = options;
  useEffect(() => {
    if (!labelOn && !magneticOn) return undefined;
    const query = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 769px) and (prefers-reduced-motion: no-preference)");
    if (!query.matches) return undefined;
    const root = document.documentElement;
    const label = labelRef.current;
    let frame = 0, x = -200, y = -200, tx = -200, ty = -200, over = false;
    let magnet = null, mx = 0, my = 0, mtx = 0, mty = 0;
    const release = () => { if (magnet) magnet.el.style.translate = ""; magnet = null; mx = my = mtx = mty = 0; };
    const tick = () => {
      frame = 0;
      x += (tx - x) * .26; y += (ty - y) * .26;
      if (label) label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (magnet) {
        mx += (mtx - mx) * .2; my += (mty - my) * .2;
        magnet.el.style.translate = `${mx.toFixed(2)}px ${my.toFixed(2)}px`;
        if (!magnet.active && Math.abs(mx) < .08 && Math.abs(my) < .08) release();
      }
      if (Math.abs(tx - x) > .3 || Math.abs(ty - y) > .3 || magnet) frame = requestAnimationFrame(tick);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(tick); };
    const setOver = (value) => {
      if (over === value) return;
      over = value;
      label?.classList.toggle("is-visible", value);
      root.toggleAttribute("data-cursor-label-active", value);
    };
    const move = (event) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      tx = event.clientX; ty = event.clientY;
      const target = event.target instanceof Element ? event.target : null;
      if (labelOn) {
        const next = Boolean(target?.closest("[data-cursor-label]"));
        if (next && !over) { x = tx; y = ty; }
        setOver(next);
      }
      if (magneticOn) {
        const element = target?.closest(MAGNETIC_SELECTOR);
        if (element && !element.disabled) {
          if (magnet && magnet.el !== element) release();
          if (!magnet) magnet = { el: element, active: true };
          magnet.active = true;
          const rect = element.getBoundingClientRect();
          const dx = (tx - (rect.left + rect.width / 2 - mx)) / (rect.width / 2);
          const dy = (ty - (rect.top + rect.height / 2 - my)) / (rect.height / 2);
          mtx = clamp(dx) * strength; mty = clamp(dy) * strength * .6;
        } else if (magnet) { magnet.active = false; mtx = mty = 0; }
      }
      schedule();
    };
    const leave = () => { setOver(false); if (magnet) { magnet.active = false; mtx = mty = 0; } schedule(); };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", leave, { passive: true });
    window.addEventListener("blur", leave);
    root.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", leave);
      window.removeEventListener("blur", leave);
      root.removeEventListener("pointerleave", leave);
      setOver(false);
      release();
    };
  }, [labelOn, magneticOn, strength]);
  if (!labelOn) return null;
  const text = locale === "vi" ? options.text : translatePhrase(options.text, locale);
  return <div ref={labelRef} className="cursor-label" aria-hidden="true" data-cursor-label-bubble="" style={options.style}>
    <span style={toCss(settings.cursorLabelStyle, { responsive: false })}>{text}</span>
  </div>;
}
