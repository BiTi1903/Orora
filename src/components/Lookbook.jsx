import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import useHomeContent from "../hooks/useHomeContent";
import useProducts from "../hooks/useProducts";
import { videoPosterFromUrl } from "../lib/cloudinary";
import { normalizeLookbook, safeVideoUrl, SAMPLE_LOOKBOOK_ITEMS } from "../lib/lookbook";
import { sloganAppearance, sloganTextStyle } from "../lib/product-slogan";
import { productPath } from "../lib/product-identity";
import { useStorefrontTranslate } from "../lib/i18n";
import "../styles/lookbook.css";

function LookbookCard({
  item,
  aspectRatio,
  product,
  products,
  itemFrame,
  titleStyle,
  captionStyle,
  preview,
  tr,
}) {
  const videoRef = useRef(null);
  const src = safeVideoUrl(item.videoUrl);
  const poster = item.posterUrl?.trim() || videoPosterFromUrl(src);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !src) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = !window.IntersectionObserver;
    const update = () => {
      if (!visible || motion.matches || document.hidden) {
        el.pause();
        return;
      }
      if (el.getAttribute("src") !== src) el.src = src;
      el.play().catch(() => {});
    };
    const observer = window.IntersectionObserver && new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .05;
      update();
    }, { threshold: .05 });
    observer?.observe(el);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer?.disconnect();
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      el.pause();
      el.removeAttribute("src");
      el.load();
    };
  }, [src]);

  return (
    <article className="lookbook-card" style={itemFrame.style}>
      <div
        className="lookbook-media"
        style={{ "--lookbook-aspect": aspectRatio }}
      >
        {item.tag?.trim() && <span className="lookbook-tag">{tr(item.tag)}</span>}
        {src ? (
          <video ref={videoRef} className="lookbook-video" poster={poster || undefined}
            muted loop playsInline disablePictureInPicture disableRemotePlayback preload="none" />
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

export function LookbookView({ value, products = [], preview = false, compact = false, currentProduct = null, sectionProps }) {
  const tr = useStorefrontTranslate({ preview });
  const lb = normalizeLookbook(value);
  const [detailSlide, setDetailSlide] = useState(0);
  const [mobileDot, setMobileDot] = useState(0);
  const gridRef = useRef(null);

  const enabledItems = lb.items.filter((item) => item.enabled !== false && (preview || safeVideoUrl(item.videoUrl)));
  const items = enabledItems.length ? enabledItems : preview ? (compact ? SAMPLE_LOOKBOOK_ITEMS.slice(0, 1) : SAMPLE_LOOKBOOK_ITEMS) : [];

  if (!preview && (!items.length || (compact ? !lb.showOnProductDetail : !lb.enabled))) return null;

  const frame = sloganAppearance(lb.card);
  const itemFrame = sloganAppearance(lb.itemCard);
  const eyebrowStyle = sloganTextStyle(lb.eyebrowStyle);
  const headingStyle = sloganTextStyle(lb.headingStyle);
  const bodyStyle = sloganTextStyle(lb.bodyStyle);
  const cardTitleStyle = sloganTextStyle(lb.cardTitleStyle);
  const cardCaptionStyle = sloganTextStyle(lb.cardCaptionStyle);

  const isDetailCarousel = compact && items.length > 1 && lb.detailLayout !== "stack";
  const safeSlide = Math.min(detailSlide, Math.max(0, items.length - 1));
  const visibleItems = isDetailCarousel ? [items[safeSlide]] : items;

  const cols = compact ? 1 : Math.min(lb.columnsDesktop, Math.max(1, visibleItems.length));
  const hasCustomBox = Boolean(lb.card?.backgroundColor || lb.card?.borderColor || lb.card?.borderWidth);
  const sectionVariant = compact ? "is-sidebar" : `is-width-${lb.containerWidth} is-style-${hasCustomBox ? "boxed" : lb.sectionStyle}`;

  const showHeader = (!compact || lb.showHeaderOnDetail !== false) && (
    Boolean(lb.eyebrow?.trim()) ||
    (frame.showTitle && (Boolean(lb.title?.trim()) || Boolean(lb.highlight?.trim()))) ||
    Boolean(lb.description?.trim())
  );

  const handleMobileScroll = () => {
    const el = gridRef.current;
    if (!el || items.length < 2) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 4) return;
    const idx = Math.round((el.scrollLeft / maxScroll) * (items.length - 1));
    if (idx !== mobileDot) setMobileDot(Math.max(0, Math.min(items.length - 1, idx)));
  };

  return (
    <section
      {...sectionProps}
      id={compact ? undefined : "lookbook"}
      data-mobile-placement={compact ? lb.mobilePlacement || "afterPurchase" : undefined}
      className={`lookbook-section ${sectionVariant}`}
      aria-label={lb.title || "Lookbook ORORA"}
      style={frame.style}
    >
      {showHeader && (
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
      )}

      <div
        ref={gridRef}
        onScroll={!compact && items.length > 1 ? handleMobileScroll : undefined}
        className={`lookbook-grid${cols === 1 ? " is-single" : cols === 2 && !["4/3", "3/2", "16/9", "21/9"].includes(lb.aspectRatio) ? " is-compact" : ""}`}
        style={{ "--lookbook-cols": cols }}
      >
        {visibleItems.map((item) => {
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

      {isDetailCarousel && (
        <div className="lookbook-detail-nav">
          <button
            type="button"
            className="lookbook-detail-arrow"
            aria-label={tr("Video trước")}
            onClick={(e) => {
              e.stopPropagation();
              setDetailSlide((safeSlide - 1 + items.length) % items.length);
            }}
          >
            ‹
          </button>
          <span className="lookbook-detail-count">{safeSlide + 1} / {items.length}</span>
          <button
            type="button"
            className="lookbook-detail-arrow"
            aria-label={tr("Video tiếp theo")}
            onClick={(e) => {
              e.stopPropagation();
              setDetailSlide((safeSlide + 1) % items.length);
            }}
          >
            ›
          </button>
        </div>
      )}

      {!compact && items.length > 1 && (
        <div className="lookbook-dots" aria-hidden="true">
          {items.map((item, idx) => (
            <span key={item.id} className={`lookbook-dot${idx === mobileDot ? " is-active" : ""}`} />
          ))}
        </div>
      )}
    </section>
  );
}

export default function Lookbook() {
  const home = useHomeContent();
  const hasLookbook = (!home.loading || home.shellReady) && home.lookbook?.enabled !== false && Array.isArray(home.lookbook?.items) && home.lookbook.items.some((item) => item?.enabled !== false && safeVideoUrl(item?.videoUrl));
  const { products } = useProducts({ enabled: hasLookbook });
  if (!hasLookbook) return null;
  return <LookbookView value={home.lookbook} products={products} />;
}
