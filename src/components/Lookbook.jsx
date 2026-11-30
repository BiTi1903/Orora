import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import useHomeContent from "../hooks/useHomeContent";
import useProducts from "../hooks/useProducts";
import { videoPosterFromUrl } from "../lib/cloudinary";
import { lookbookItemsForProduct, normalizeLookbook, safeVideoUrl, SAMPLE_LOOKBOOK_ITEMS } from "../lib/lookbook";
import { sloganAppearance, sloganTextStyle } from "../lib/product-slogan";
import { productPath } from "../lib/product-identity";
import { useLocale, translatePhrase } from "../lib/i18n";
import "../styles/lookbook.css";

function LookbookCard({
  item,
  aspectRatio,
  autoplayMuted,
  isPlaying,
  onPlay,
  onStop,
  product,
  products,
  itemFrame,
  titleStyle,
  captionStyle,
  preview,
  tr,
}) {
  const videoRef = useRef(null);
  const [userMuted, setUserMuted] = useState(null);
  const muted = userMuted ?? autoplayMuted;
  const src = safeVideoUrl(item.videoUrl);
  const poster = item.posterUrl?.trim() || videoPosterFromUrl(src);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !src) return;
    if (autoplayMuted && !isPlaying) {
      el.muted = true;
      if (typeof IntersectionObserver !== "function") return;
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) el.play().catch(() => {});
            else el.pause();
          }
        },
        { threshold: 0.35 },
      );
      io.observe(el);
      return () => io.disconnect();
    }
    if (isPlaying) {
      el.muted = muted;
      el.play().catch(() => {});
    } else if (!autoplayMuted) {
      el.pause();
    }
  }, [autoplayMuted, isPlaying, muted, src]);

  const togglePlay = () => {
    if (!src) return;
    if (isPlaying) {
      onStop();
    } else {
      setUserMuted(false);
      onPlay();
    }
  };

  const toggleMute = (event) => {
    event.stopPropagation();
    const next = !muted;
    setUserMuted(next);
    if (videoRef.current) videoRef.current.muted = next;
  };

  const showPlayOverlay = Boolean(src) && !isPlaying && !autoplayMuted;

  return (
    <article className="lookbook-card" style={itemFrame.style}>
      <div
        className="lookbook-media"
        style={{ "--lookbook-aspect": aspectRatio }}
        onClick={togglePlay}
      >
        {item.tag?.trim() && <span className="lookbook-tag">{tr(item.tag)}</span>}
        {src ? (
          <>
            <video
              ref={videoRef}
              className="lookbook-video"
              src={src}
              poster={poster || undefined}
              playsInline
              loop={autoplayMuted}
              muted={muted}
              controls={isPlaying}
              preload="metadata"
              onEnded={() => { if (!autoplayMuted) onStop(); }}
              onClick={(e) => { if (isPlaying) e.stopPropagation(); }}
            />
            {showPlayOverlay && (
              <button
                type="button"
                className="lookbook-play-btn"
                aria-label={`Phát video ${item.title || "Lookbook"}`}
                onClick={(e) => { e.stopPropagation(); togglePlay(); }}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11-6.86a1 1 0 0 0 0-1.7l-11-6.86A1 1 0 0 0 8 5.14Z" />
                </svg>
              </button>
            )}
            {autoplayMuted && !isPlaying && (
              <button
                type="button"
                className="lookbook-mute-btn"
                aria-label={muted ? "Bật tiếng" : "Tắt tiếng"}
                onClick={toggleMute}
              >
                {muted ? "🔇" : "🔊"}
              </button>
            )}
          </>
        ) : poster ? (
          <img className="lookbook-poster" src={poster} alt={item.title || "ORORA Lookbook"} loading="lazy" decoding="async" />
        ) : (
          <div className="lookbook-placeholder">
            <div>
              <span>Chưa có video</span>
              <strong>ORORA LOOKBOOK</strong>
            </div>
          </div>
        )}
      </div>

      {(item.title?.trim() || item.caption?.trim() || product) && (
        <div className="lookbook-body">
          {item.title?.trim() && (
            <h3 className="lookbook-card-title" style={titleStyle}>
              {tr(item.title)}
            </h3>
          )}
          {item.caption?.trim() && (
            <p className="lookbook-card-caption" style={captionStyle}>
              {tr(item.caption)}
            </p>
          )}
          {product && (
            <Link
              className="lookbook-product-link"
              to={productPath(product, products)}
              onClick={preview ? (e) => e.preventDefault() : undefined}
            >
              {tr("Xem sản phẩm")} →
            </Link>
          )}
        </div>
      )}
    </article>
  );
}

export function LookbookView({ value, products = [], preview = false, compact = false, currentProduct = null }) {
  const locale = useLocale();
  const tr = (val) => (!preview && locale !== "vi" ? translatePhrase(val, locale) : val);
  const lb = normalizeLookbook(value);
  const [playingId, setPlayingId] = useState("");

  const enabledItems = compact
    ? lookbookItemsForProduct(lb, currentProduct, { preview })
    : lb.items.filter((item) => item.enabled !== false && (preview || safeVideoUrl(item.videoUrl)));
  const items = enabledItems.length ? enabledItems : preview ? (compact ? SAMPLE_LOOKBOOK_ITEMS.slice(0, 1) : SAMPLE_LOOKBOOK_ITEMS) : [];

  if (!preview && (!items.length || (compact ? !lb.showOnProductDetail : !lb.enabled))) return null;

  const frame = sloganAppearance(lb.card);
  const itemFrame = sloganAppearance(lb.itemCard);
  const eyebrowStyle = sloganTextStyle(lb.eyebrowStyle);
  const headingStyle = sloganTextStyle(lb.headingStyle);
  const bodyStyle = sloganTextStyle(lb.bodyStyle);
  const cardTitleStyle = sloganTextStyle(lb.cardTitleStyle);
  const cardCaptionStyle = sloganTextStyle(lb.cardCaptionStyle);

  const cols = compact ? 1 : Math.min(lb.columnsDesktop, Math.max(1, items.length));

  return (
    <section
      id={compact ? undefined : "lookbook"}
      className={compact ? "lookbook-section is-sidebar" : `lookbook-section is-width-${lb.containerWidth}`}
      aria-label={lb.title || "Lookbook ORORA"}
      style={frame.style}
    >
      <header className="lookbook-header">
        {lb.eyebrow?.trim() && (
          <p className="lookbook-eyebrow" style={eyebrowStyle}>
            {tr(lb.eyebrow)}
          </p>
        )}
        {frame.showTitle && (lb.title?.trim() || lb.highlight?.trim()) && (
          <h2 className="lookbook-title" style={headingStyle}>
            {tr(lb.title)}{" "}
            {lb.highlight?.trim() && <em>{tr(lb.highlight)}</em>}
          </h2>
        )}
        {lb.description?.trim() && (
          <p className="lookbook-desc" style={bodyStyle}>
            {tr(lb.description)}
          </p>
        )}
      </header>

      <div
        className={`lookbook-grid${cols === 1 ? " is-single" : cols === 2 && !["4/3", "3/2", "16/9", "21/9"].includes(lb.aspectRatio) ? " is-compact" : ""}`}
        style={{ "--lookbook-cols": cols }}
      >
        {items.map((item) => {
          const linkedProduct = item.productId
            ? products.find((p) => p.id === item.productId || p.slug === item.productId)
            : null;
          const sameAsCurrent = Boolean(
            currentProduct &&
            linkedProduct &&
            (linkedProduct.id === currentProduct.id || linkedProduct.slug === currentProduct.slug),
          );
          return (
            <LookbookCard
              key={item.id}
              item={item}
              aspectRatio={item.aspectRatio || lb.aspectRatio}
              autoplayMuted={lb.autoplayMuted}
              isPlaying={playingId === item.id}
              onPlay={() => setPlayingId(item.id)}
              onStop={() => setPlayingId((cur) => (cur === item.id ? "" : cur))}
              product={sameAsCurrent ? null : linkedProduct}
              products={products}
              itemFrame={itemFrame}
              titleStyle={cardTitleStyle}
              captionStyle={cardCaptionStyle}
              preview={preview}
              tr={tr}
            />
          );
        })}
      </div>
    </section>
  );
}

export default function Lookbook() {
  const home = useHomeContent();
  const hasLookbook = !home.loading && home.lookbook?.enabled !== false && Array.isArray(home.lookbook?.items) && home.lookbook.items.some((item) => item?.enabled !== false && safeVideoUrl(item?.videoUrl));
  const { products } = useProducts({ enabled: hasLookbook });
  if (!hasLookbook) return null;
  return <LookbookView value={home.lookbook} products={products} />;
}
