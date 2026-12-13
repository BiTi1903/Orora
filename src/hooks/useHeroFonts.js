import { useEffect, useState } from "react";

const familyName = name => name.replace(/["']/g, "").trim().toLowerCase();

export default function useHeroFonts(section) {
  const [state, setState] = useState(() =>
    typeof document === "undefined" || !document.fonts ? "ready" : "pending",
  );
  useEffect(() => {
    if (!document.fonts) return;
    let alive = true;
    const timer = setTimeout(() => {
      if (alive) setState("fallback");
    }, 1000);
    const frame = requestAnimationFrame(() => {
      // FontFaceSet.ready also resolves when a download fails. Only consider
      // families in use in this hero, without starting extra font downloads.
      const families = new Set();
      for (const element of section.current?.querySelectorAll(".hero-content,.hero-title,.hero-rotator,.rotator-box em,.hero-btn") || []) {
        families.add(familyName(getComputedStyle(element).fontFamily.split(",")[0]));
      }
      document.fonts.ready.then(fonts => {
        if (!alive) return;
        clearTimeout(timer);
        const failed = [...fonts].some(face => face.status === "error" && families.has(familyName(face.family)));
        setState(failed ? "fallback" : "ready");
      });
    });
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [section]);
  return state;
}
