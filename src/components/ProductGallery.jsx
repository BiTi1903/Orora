import {useStorefrontTranslate} from "../lib/i18n";
import { useEffect, useRef, useState } from "react";
import GalleryImage from "./GalleryImage";
import { cdnSrc, THUMB, productMainImage } from "../lib/image-cdn";
import { mobileImageVars, imageFrameMetrics, imageFrameBorderStyle } from "../lib/image-layout";

// Khung ảnh trang chi tiết sản phẩm: ảnh chính (kính lúp khi rê chuột, vuốt ngang trên điện thoại, nút trước/sau)
// và dải ảnh phụ. Ảnh đang xem (activeImageIndex) do ProductDetail giữ vì thanh mua cố định và lightbox cũng dùng.
export default function ProductGallery({
  product,
  preview,
  onSelect,
  select,
  selectedClass,
  visible,
  imageLayout,
  thumbsLayout,
  classic,
  galleryKey,
  allImages,
  safeIndex,
  displaySrc,
  thumbPool,
  setActiveImageIndex,
  setLightboxOpen,
}) {
  const tr = useStorefrontTranslate({preview});
  const imageBoxRef = useRef(null);
  const lastTouchAtRef = useRef(0);
  const [zoomActive, setZoomActive] = useState(false);
  const [zoomHiRes, setZoomHiRes] = useState(false);
  const zoomPointer = useRef({ frame: 0 });
  useEffect(() => {
    if (preview || !displaySrc || !window.matchMedia("(any-hover: hover)").matches) return;
    const pointer = zoomPointer.current;
    const invalidate = () => { pointer.rect = null; };
    const observer = new ResizeObserver(invalidate);
    if (imageBoxRef.current) observer.observe(imageBoxRef.current);
    window.addEventListener("scroll", invalidate, { passive: true, capture: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", invalidate, true);
      cancelAnimationFrame(pointer.frame);
      pointer.frame = 0;
      invalidate();
    };
  }, [displaySrc, preview]);

  function moveZoom(event) {
    if (Date.now() - lastTouchAtRef.current < 600 || event.target.closest("button")) return;
    const pointer = zoomPointer.current;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (pointer.frame) return;
    pointer.frame = requestAnimationFrame(() => {
      pointer.frame = 0;
      const box = imageBoxRef.current;
      if (!box) return;
      const rect = pointer.rect ??= box.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const percent = ratio => Math.max(0, Math.min(100, ratio * 100)).toFixed(2) + "%";
      box.style.setProperty("--zoom-x", percent((pointer.x - rect.left) / rect.width));
      box.style.setProperty("--zoom-y", percent((pointer.y - rect.top) / rect.height));
    });
    if (!zoomHiRes) setZoomHiRes(true);
    if (!zoomActive) setZoomActive(true);
  }

  const [thumbStart, setThumbStart] = useState(0);
  const thumbTouchStart = useRef(null);
  const swipeStartRef = useRef(null);
  // Đổi sản phẩm (hoặc bộ ảnh) thì dải ảnh phụ quay về đầu.
  const [previousGalleryKey, setPreviousGalleryKey] = useState(galleryKey);
  if (previousGalleryKey !== galleryKey) {
    setPreviousGalleryKey(galleryKey);
    setThumbStart(0);
  }

  const promoteToMain = (src, toggle = true) => {
    const idx = allImages.indexOf(src);
    if (idx < 0) return;
    setActiveImageIndex((current) => (toggle && current === idx && idx > 0 ? 0 : idx));
  };
  const stepMainImage = (delta) => {
    if (allImages.length <= 1) return;
    setActiveImageIndex((current) => (current + delta + allImages.length) % allImages.length);
  };

  // Layout từ Visual Builder — ngang/margin/padding cả khối; dọc chỉ khung ảnh chính
  const n = (v) => {
    const x = Number(v);
    return Number.isFinite(x) ? x : 0;
  };
  const px = (v) => `${n(v)}px`;

  const { mL, mR, mT, mB, fixedHeight, widthExpr: galleryWidth } = imageFrameMetrics(imageLayout, { minWidthPercent: 20 });

  // Cả khối gallery (ảnh chính + ảnh phụ) đi cùng nhau
  const galleryStyle = {
    backgroundColor: imageLayout.galleryBackground,
    borderRadius: imageLayout.galleryRadius != null ? px(imageLayout.galleryRadius) : undefined,
    width: galleryWidth,
    maxWidth: imageLayout.maxWidth != null && n(imageLayout.maxWidth) > 0
      ? px(imageLayout.maxWidth)
      : "100%",
    boxSizing: "border-box",
    marginTop: px(mT),
    marginRight: px(mR),
    marginBottom: px(mB),
    marginLeft: px(mL),
    gap: px(imageLayout.gap ?? 14),
  };

  const mainImageBoxStyle = {
    ...mobileImageVars(imageLayout, classic),
    width: "100%",
    ["--pd-height"]: fixedHeight != null ? `${fixedHeight}px` : "auto",
    ["--pd-aspect"]:
      fixedHeight != null
        ? "auto"
        : imageLayout.aspectRatio || "3 / 4",
    height: fixedHeight != null ? `${fixedHeight}px` : undefined,
    minHeight: fixedHeight != null ? `${fixedHeight}px` : undefined,
    maxHeight: fixedHeight != null ? `${fixedHeight}px` : undefined,
    aspectRatio:
      fixedHeight != null
        ? "auto"
        : imageLayout.aspectRatio || undefined,
    ...imageFrameBorderStyle(imageLayout),
    paddingTop: px(imageLayout.paddingTop),
    paddingRight: px(imageLayout.paddingRight),
    paddingBottom: px(imageLayout.paddingBottom),
    paddingLeft: px(imageLayout.paddingLeft),
    boxSizing: "border-box",
  };

  const objectFitValue = imageLayout.objectFit || "cover";

  const thumbsWrapStyle = {
    "--pd-arrow-color": thumbsLayout.arrowColor || "var(--rose-deep)",
    "--pd-arrow-gap": `${Math.max(0, Math.min(32, Number(thumbsLayout.arrowGap ?? 10) || 0))}px`,
    marginTop: px(thumbsLayout.marginTop),
    marginRight: px(thumbsLayout.marginRight),
    marginBottom: px(thumbsLayout.marginBottom),
    marginLeft: px(thumbsLayout.marginLeft),
    paddingTop: px(thumbsLayout.paddingTop),
    paddingRight: px(thumbsLayout.paddingRight),
    paddingBottom: px(thumbsLayout.paddingBottom),
    paddingLeft: px(thumbsLayout.paddingLeft),
    boxSizing: "border-box",
  };

  const thumbsGridStyle = {
    gap: thumbsLayout.gap != null ? px(thumbsLayout.gap) : "10px",
  };

  const thumbSize =
    thumbsLayout.height != null && Number(thumbsLayout.height) > 0
      ? Number(thumbsLayout.height)
      : null;

  const thumbBtnBaseStyle = {
    borderRadius: px(thumbsLayout.radius),
    borderWidth: px(thumbsLayout.borderWidth),
    borderStyle:
      thumbsLayout.borderWidth != null && Number(thumbsLayout.borderWidth) > 0
        ? "solid"
        : "solid",
    borderColor: thumbsLayout.borderColor || "transparent",
    "--pd-thumb-size": thumbSize != null ? `${thumbSize}px` : undefined,
  };

  // Show two secondary images with faded previews of the neighboring images.
  const visibleThumbs = (() => {
    if (thumbPool.length <= 2) return thumbPool;
    return [0, 1].map(
      (offset) => thumbPool[(thumbStart + offset) % thumbPool.length]
    );
  })();

  const canSlideThumbs = thumbPool.length > 2;
  const singleTarget = thumbPool.length === 1 ? allImages[(safeIndex + 1) % allImages.length] : null;
  const pairIndex = thumbPool.indexOf(displaySrc);
  const prevThumb = canSlideThumbs ? thumbPool[(thumbStart - 1 + thumbPool.length) % thumbPool.length] : thumbPool.length === 2 ? thumbPool[pairIndex === 1 ? 0 : 1] : singleTarget;
  const nextThumb = canSlideThumbs ? thumbPool[(thumbStart + 2) % thumbPool.length] : thumbPool.length === 2 ? thumbPool[pairIndex === 0 ? 1 : 0] : singleTarget;
  const goThumbPrev = () => {
    if (!canSlideThumbs) return;
    setThumbStart((s) => (s - 1 + thumbPool.length) % thumbPool.length);
  };
  const goThumbNext = () => {
    if (!canSlideThumbs) return;
    setThumbStart((s) => (s + 1) % thumbPool.length);
  };

  return (
    <div className="product-detail-gallery" style={galleryStyle}>
      <div
        ref={imageBoxRef}
        className={`product-detail-image ${!preview && displaySrc ? "is-interactive " : ""}${selectedClass("pdImage")}${
          fixedHeight != null ? " product-detail-image--fixed-h" : ""
        }`}
        style={{
          ...mainImageBoxStyle,
          ["--pd-object-fit"]: objectFitValue,
        }}
        data-builder-key={preview ? "pdImage" : undefined}
        data-zooming={!preview && displaySrc ? String(zoomActive) : undefined}
        tabIndex={!preview && displaySrc ? 0 : undefined}
        aria-label={!preview && displaySrc ? "Di chuột để phóng to, chạm để mở ảnh toàn màn hình" : undefined}
        onClick={preview ? select("pdImage") : undefined}
        onMouseEnter={!preview && displaySrc ? moveZoom : undefined}
        onMouseMove={!preview && displaySrc ? moveZoom : undefined}
        onMouseLeave={!preview && displaySrc ? () => {
          if (Date.now() - lastTouchAtRef.current < 600) return;
          zoomPointer.current.rect = null;
          setZoomActive(false);
        } : undefined}
        onKeyDown={
          !preview && displaySrc
            ? (event) => {
                if(event.target !== event.currentTarget)return;
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setZoomHiRes(true);
                  setZoomActive((current) => !current);
                } else if (event.key === "Escape" && zoomActive) {
                  setZoomActive(false);
                } else if (allImages.length > 1 && event.key === "ArrowLeft") {
                  event.preventDefault();
                  setZoomActive(false);
                  stepMainImage(-1);
                } else if (allImages.length > 1 && event.key === "ArrowRight") {
                  event.preventDefault();
                  setZoomActive(false);
                  stepMainImage(1);
                }
              }
            : undefined
        }
        onTouchStart={!preview && displaySrc ? (event) => {
          lastTouchAtRef.current = Date.now();
          const t = event.touches?.[0];
          if (event.target.closest("button") || event.touches.length !== 1) { swipeStartRef.current = null; return; }
          setZoomActive(false);
          if (t) {
            swipeStartRef.current = {
              x: t.clientX,
              y: t.clientY,
              moved: false,
            };
          }
        } : undefined}
        onTouchMove={!preview && displaySrc ? (event) => {
          lastTouchAtRef.current = Date.now();
          const t = event.touches?.[0];
          const start = swipeStartRef.current;
          if (!t || !start) return;
          const dx = t.clientX - start.x;
          const dy = t.clientY - start.y;
          if (Math.hypot(dx, dy) > 10) start.moved = true;
        } : undefined}
        onTouchCancel={() => { swipeStartRef.current = null; }}
        onTouchEnd={!preview && displaySrc ? (event) => {
          lastTouchAtRef.current = Date.now();
          const start = swipeStartRef.current;
          swipeStartRef.current = null;
          const t = event.changedTouches?.[0];
          if (!start || !t) return;
          const dx = t.clientX - start.x;
          const dy = t.clientY - start.y;
          if (!zoomActive && allImages.length > 1 && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            stepMainImage(dx < 0 ? 1 : -1);
            return;
          }
          if (!start.moved && Math.hypot(dx, dy) < 10) {
            setZoomActive(false);
            setLightboxOpen(true);
          }
        } : undefined}
      >
        {displaySrc ? (
          <GalleryImage
            key={product.id || product.slug}
            src={zoomHiRes ? cdnSrc(displaySrc, { w: 1600, q: "auto:best" }) : productMainImage(displaySrc, window.innerWidth)}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            alt={product.name}
            className="product-detail-main-img"
            style={{ objectFit: objectFitValue }}
          />
        ) : (
          <div className="product-detail-image-placeholder" aria-hidden="true" />
        )}
        {!preview && allImages.length > 1 && (
          <>
            <button
              type="button"
              className="product-image-nav prev"
              aria-label={tr("Ảnh trước")}
              onMouseEnter={(event) => { event.stopPropagation(); setZoomActive(false); }}
              onClick={(event) => { event.stopPropagation(); setZoomActive(false); stepMainImage(-1); }}
            >
              ‹
            </button>
            <button
              type="button"
              className="product-image-nav next"
              aria-label={tr("Ảnh sau")}
              onMouseEnter={(event) => { event.stopPropagation(); setZoomActive(false); }}
              onClick={(event) => { event.stopPropagation(); setZoomActive(false); stepMainImage(1); }}
            >
              ›
            </button>
            <span className="product-image-counter" aria-hidden="true">
              {safeIndex + 1} / {allImages.length}
            </span>
          </>
        )}
        {!preview && displaySrc && (
          <button
            type="button"
            className="product-image-zoom-hint"
            aria-label={tr("Phóng to ảnh toàn màn hình")}
            title={tr("Xem toàn màn hình")}
            onMouseEnter={(event) => { event.stopPropagation(); setZoomActive(false); }}
            onClick={(event) => {
              event.stopPropagation();
              setZoomActive(false);
              setLightboxOpen(true);
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.35-4.35M11 8v6M8 11h6" />
            </svg>
          </button>
        )}
      </div>
      {visible("thumbnails") && thumbPool.length > 0 && (
        <div
          className={`product-detail-thumbs-wrap ${selectedClass("pdThumbs")}`}
          onTouchStart={(event) => {
            const touch = event.touches[0];
            thumbTouchStart.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
          }}
          onTouchCancel={() => { thumbTouchStart.current = null; }}
          onTouchEnd={(event) => {
            const start = thumbTouchStart.current;
            thumbTouchStart.current = null;
            if (!start || !canSlideThumbs) return;
            const touch = event.changedTouches[0];
            const dx = touch.clientX - start.x;
            const dy = touch.clientY - start.y;
            if (Math.abs(dx) < 28 || Math.abs(dx) <= Math.abs(dy) * 1.3) return;
            event.preventDefault();
            if (dx < 0) goThumbNext();
            else goThumbPrev();
          }}
          style={thumbsWrapStyle}
          data-builder-key={preview ? "pdThumbs" : undefined}
          onClick={preview ? select("pdThumbs") : undefined}
        >
          {prevThumb && (
            <button
              type="button"
              className="product-detail-thumb-peek prev"
              aria-label={tr("Ảnh phụ trước")}
              onClick={(e) => {
                e.stopPropagation();
                promoteToMain(prevThumb, false);
                goThumbPrev();
              }}
            >
              <img src={cdnSrc(prevThumb, THUMB)} alt="" draggable={false} />
              <span className="thumb-chevron" aria-hidden="true" />
            </button>
          )}

          <div
            className="product-detail-thumbs"
            role="tablist"
            aria-label={tr("Ảnh phụ")}
            style={thumbsGridStyle}
          >
            {visibleThumbs.map((src, i) => {
              const isActive = displaySrc === src;
              const activeColor =
                thumbsLayout.activeBorderColor || "var(--rose-deep)";
              const idleColor =
                thumbsLayout.borderColor || "transparent";
              return (
                <button
                  key={`${src}-${i}-${thumbStart}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`${tr("Ảnh phụ")} ${thumbPool.indexOf(src) + 1}`}
                  className={`product-detail-thumb${isActive ? " is-active" : ""}`}
                  style={{
                    ...thumbBtnBaseStyle,
                    borderColor: isActive ? activeColor : idleColor,
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    promoteToMain(src);
                    if (preview && onSelect) onSelect("pdThumbs");
                  }}
                >
                  <img src={cdnSrc(src, THUMB)} alt="" draggable={false} />
                </button>
              );
            })}
          </div>

          {nextThumb && (
            <button
              type="button"
              className="product-detail-thumb-peek next"
              aria-label={tr("Ảnh phụ sau")}
              onClick={(e) => {
                e.stopPropagation();
                promoteToMain(nextThumb, false);
                goThumbNext();
              }}
            >
              <img src={cdnSrc(nextThumb, THUMB)} alt="" draggable={false} />
              <span className="thumb-chevron" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
