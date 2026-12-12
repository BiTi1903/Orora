import { useState } from "react";
import { useStorefrontTranslate } from "../lib/i18n";

// The last successful image stays mounted while the next one loads or retries.
export default function GalleryImage({ src, alt, className, ...props }) {
  const tr = useStorefrontTranslate();
  const [displayed, setDisplayed] = useState(src);
  const [loaded, setLoaded] = useState(null);
  const [failed, setFailed] = useState(() => new Set());
  const changing = displayed !== src;
  function retry(event) {
    event.stopPropagation();
    setFailed(previous => {
      const next = new Set(previous);
      next.delete(src);
      return next;
    });
    setLoaded(null);
  }
  return <>
    {(changing ? [displayed, src] : [src]).map(url => {
      if (failed.has(url)) return null;
      const incoming = changing && url === src;
      return <img {...props} key={url} src={url} alt={url === src ? alt : ""}
        className={url === src ? className : "gallery-previous-photo"}
        data-gallery-incoming={incoming ? (loaded === url ? "ready" : "loading") : undefined}
        onError={() => setFailed(previous => new Set(previous).add(url))}
        onLoad={incoming ? () => {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setDisplayed(url);
          else setLoaded(url);
        } : undefined}
        onAnimationEnd={incoming ? event => {
          if (event.animationName === "gallery-crossfade") {
            setDisplayed(url);
            setLoaded(null);
          }
        } : undefined}/>;
    })}
    {failed.has(src) && <div className="gallery-load-error" role="alert">
      {tr("Chưa tải được ảnh.")}
      <button type="button" onClick={retry}>{tr("Thử lại")}</button>
    </div>}
  </>;
}
