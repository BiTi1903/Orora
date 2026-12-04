import { useState } from "react";

// Keep the displayed photograph underneath the incoming one until its fade finishes.
export default function GalleryImage({ src, alt, className, ...props }) {
  const [displayed, setDisplayed] = useState(src);
  const [loaded, setLoaded] = useState(null);
  const changing = displayed !== src;
  return (changing ? [displayed, src] : [src]).map(url => {
    const incoming = changing && url === src;
    return <img {...props} key={url} src={url} alt={url === src ? alt : ""}
      className={url === src ? className : "gallery-previous-photo"}
      data-gallery-incoming={incoming ? (loaded === url ? "ready" : "loading") : undefined}
      onLoad={incoming ? () => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setDisplayed(url);
        else setLoaded(url);
      } : undefined}
      onAnimationEnd={incoming ? event => {
        if (event.animationName === "gallery-crossfade") { setDisplayed(url); setLoaded(null); }
      } : undefined}/>;
  });
}
