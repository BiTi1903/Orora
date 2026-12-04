import {useClassicLayout} from '../lib/storefront-layout';
import ProductViewLink from "./ProductViewLink";
import ProductCartAction from "./ProductCartAction";
import '../styles/product-card-actions.css';
import { formatProductPrice } from "../lib/commerce";
import { mobileImageVars, imageFrameMetrics, imageFrameBorderStyle } from "../lib/image-layout";
import { memo, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { flushSync } from "react-dom";
import { splitColor, toCss } from "../lib/typography";
import ProductSlideshow from "./ProductSlideshow";
import { cdnSrc, CARD, responsiveImage } from "../lib/image-cdn";
import { prepareProductDetail, navigateWithImage } from "../lib/product-navigation";
import { useLocale, translatePhrase } from "../lib/i18n";

function ProductCard({
  productId,
  stock,
  image,
  secondaryImage = "",
  imageSizes,
  stationaryView = false,
  stationaryCart = false,
  number,
  name,
  description,
  price,
  slug,
  styles = {},
  preview = false,
  selectedElement = "",
  onSelect,
  /* Đổi tên key khi chọn trong builder (vd: cardName → relName ở trang chi tiết) */
  keyMap = null,
    /* true = ngang/margin áp dụng cả thẻ (ảnh + tên + mô tả + giá đi cùng) */
  groupLayout = false,
}) {
  const classic = useClassicLayout();
  const locale = useLocale();
  const tr = (val) => (!preview && locale !== "vi" ? translatePhrase(val, locale) : val);
  const location = useLocation();
  const navigate = useNavigate();
  const catalogState = location.pathname === "/" ? { catalogSearch: location.search } : undefined;
  const mobile=styles.mobileActions||{};
  const desktop=styles.desktopActions||{},desktopPrice=desktop.price||{};
  const bounded=(value,fallback,min,max)=>{const number=Number(value??fallback);return Math.max(min,Math.min(max,Number.isFinite(number)?number:fallback));};
  const desktopVars={'--mobile-card-price-size':`${bounded(mobile.priceSize,styles.price?.mobileFontSize||14,12,72)}px`,'--mobile-card-price-align':mobile.priceAlign||'left','--desktop-card-title-align':desktop.titleAlign||'left','--desktop-action-width':`${bounded(desktop.buttonWidth,104,72,180)}px`,'--desktop-action-gap':`${bounded(desktop.gap,10,4,24)}px`,'--desktop-action-radius':desktop.radius == null ? 'var(--shop-button-radius,26px)' : `${bounded(desktop.radius,14,0,28)}px`,'--desktop-action-bg':desktop.background||'var(--store-button-pink)','--desktop-action-color':desktop.color||'#ffffff','--desktop-action-font-size':`${bounded(desktop.fontSize,13,10,20)}px`,'--desktop-price-size':`${bounded(desktopPrice.fontSize,20,12,36)}px`,'--desktop-price-weight':desktopPrice.fontWeight||600,'--desktop-price-family':desktopPrice.fontFamily||'var(--font-body)','--desktop-price-style':desktopPrice.fontStyle||(desktopPrice.italic?'italic':'normal'),'--desktop-price-align':desktopPrice.textAlign||'left','--desktop-price-spacing':typeof desktopPrice.letterSpacing==='number'?`${desktopPrice.letterSpacing}px`:desktopPrice.letterSpacing||'0px','--desktop-price-line-height':desktopPrice.lineHeight||1.35,'--desktop-price-color':desktopPrice.color||styles.price?.color||'var(--rose-deep)'};
  const frameRef = useRef(null);
  const rectRef = useRef(null);
  const rafRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const k = (name) => keyMap?.[name] || name;

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  /* màu tên đi qua biến CSS để giữ hiệu ứng đổi màu khi rê chuột */
  const { color: nameColor, rest: nameRest } = splitColor(styles.name);
  const nameStyle = nameColor
    ? { ...nameRest, "--pc-name": nameColor }
    : nameRest;

  // Điện thoại: vệt sáng quét qua ảnh một lần khi thẻ hiện ra trên màn hình.
  useEffect(() => {
    const el = frameRef.current;
    if (preview || !el || typeof IntersectionObserver === "undefined" || window.matchMedia("(hover: hover)").matches) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { el.setAttribute("data-sheen-in", ""); observer.disconnect(); }
    }, { threshold: 0.6 });
    observer.observe(el);
    return () => observer.disconnect();
  }, [preview]);

  const handleEnter = () => {
    if (preview) return;
    const el = frameRef.current;
    if (!el || !window.matchMedia("(hover: hover)").matches) return;
    rectRef.current = el.getBoundingClientRect();
  };

  const handleMove = (e) => {
    if (preview) return;
    const el = frameRef.current;
    if (!el || !window.matchMedia("(hover: hover)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    pointerRef.current.x = e.clientX;
    pointerRef.current.y = e.clientY;
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      const target = frameRef.current;
      if (!target) return;
      const r = rectRef.current || target.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const x = (pointerRef.current.x - r.left) / r.width;
      const y = (pointerRef.current.y - r.top) / r.height;
      target.style.setProperty("--tx", ((x - 0.5) * 2).toFixed(3));
      target.style.setProperty("--ty", ((0.5 - y) * 2).toFixed(3));
      target.style.setProperty("--mx", `${x * 100}%`);
      target.style.setProperty("--my", `${y * 100}%`);
    });
  };

  const handleLeave = () => {
    if (preview) return;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    rectRef.current = null;
    const el = frameRef.current;
    if (!el) return;
    el.style.setProperty("--tx", "0");
    el.style.setProperty("--ty", "0");
  };

  const select = (key) => (e) => {
    if (!preview || !onSelect) return;
    e.preventDefault();
    e.stopPropagation();
    onSelect(key);
  };

  const selectedClass = (key) =>
    preview && selectedElement === key ? "builder-selected" : "";

  const prepare = () => { if (!preview) prepareProductDetail(image); };
  const openDetail = (event) => {
    if (preview) return;
    const img = frameRef.current?.querySelector("img");
    if (!navigateWithImage(event, { image, img, go: () => flushSync(() => navigate(`/product/${slug}`, { state: catalogState })) })) prepare();
  };
  // Chạm (pointerdown) là bắt đầu tải trang chi tiết + ảnh, trước khi nhấc tay.
  const intentProps = { onPointerEnter: event => { if (event.pointerType === "mouse") prepare(); }, onPointerDown: prepare, onFocus: prepare, onClick: openDetail };
  const ImageWrap = preview ? "div" : Link;
  const imageProps = preview
    ? {}
    : { to: `/product/${slug}`, state: catalogState, ...intentProps };

  const imageLayout = styles.imageLayout || {};
  const n = (v) => {
    const x = Number(v);
    return Number.isFinite(x) ? x : 0;
  };
  const px = (v) => `${n(v)}px`;

  // Ngang: % thẻ; trừ margin trái/phải để margin phải/trái nhìn thấy được
  const { mL, mR, mT, mB, fixedHeight, widthExpr } = imageFrameMetrics(imageLayout, { minWidthPercent: 10 });

  // Padding: absolute con → inset thủ công
  const padT = px(imageLayout.paddingTop);
  const padR = px(imageLayout.paddingRight);
  const padB = px(imageLayout.paddingBottom);
  const padL = px(imageLayout.paddingLeft);

  const imageFrameStyle = {
    ...mobileImageVars(imageLayout, classic),
    // Biến CSS để thắng rule trong collection.css
    ["--pc-width"]: widthExpr,
    ["--pc-height"]: fixedHeight != null ? `${fixedHeight}px` : "auto",
    ["--pc-aspect"]:
      fixedHeight != null
        ? "unset"
        : imageLayout.aspectRatio || "4 / 5",
    width: widthExpr,
    maxWidth: "100%",
    height: fixedHeight != null ? `${fixedHeight}px` : "auto",
    aspectRatio:
      fixedHeight != null
        ? "unset"
        : imageLayout.aspectRatio || undefined,
    ...imageFrameBorderStyle(imageLayout),
    marginTop: px(mT),
    marginRight: px(mR),
    marginBottom: px(mB),
    marginLeft: px(mL),
    boxSizing: "border-box",
    ["--pc-object-fit"]: imageLayout.objectFit || "cover",
  };
  /* Cả thẻ: chiều ngang + margin nằm ở khung ngoài, nên tên / mô tả / giá đi theo ảnh.
     Khung ảnh bên trong luôn đầy 100% bề ngang của thẻ (chiều dọc, bo góc, viền vẫn ở ảnh). */
  const frameStyle = groupLayout
    ? {
        ...imageFrameStyle,
        ["--pc-width"]: "100%",
        width: "100%",
        marginTop: 0,
        marginRight: 0,
        marginBottom: 0,
        marginLeft: 0,
      }
    : imageFrameStyle;

    const itemStyle = groupLayout
    ? {
        width: widthExpr,
        maxWidth: "100%",
        marginTop: px(mT),
        marginBottom: px(mB),
        /* Không đặt margin trái/phải → tự căn giữa; có đặt thì dùng đúng số admin nhập */
        marginRight: mR ? px(mR) : "auto",
        marginLeft: mL ? px(mL) : "auto",
        boxSizing: "border-box",
      }
    : undefined;
  const mediaInsetStyle = {
    top: padT,
    right: padR,
    bottom: padB,
    left: padL,
  };

  return (
    <div
      className={`gallery-item ${preview ? "gallery-item--preview" : ""}`}
      style={{...itemStyle,...desktopVars}}
      data-mobile-actions={mobile.layout==='stacked'?'stacked':'compact'}
    >      <div
        className={`gallery-image tilt ${selectedClass(k("cardImage"))}`}
        ref={frameRef}
        onMouseEnter={handleEnter}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
style={frameStyle}        data-builder-key={preview ? k("cardImage") : undefined}
        onClick={select(k("cardImage"))}
      >
        <ImageWrap
          className="product-slideshow-link"
          style={mediaInsetStyle}
          {...imageProps}
        >
          <ProductSlideshow
            images={[cdnSrc(image, CARD)]}
            alt={name}
            sizes={imageSizes}
            showDots={false}
          />
          {!preview && secondaryImage && secondaryImage !== image && (
            <img
              className="gallery-image-secondary"
              key={secondaryImage}
              {...responsiveImage(secondaryImage, {width: 1200, widths: [800, 1200, 1600], sizes: imageSizes || "(min-width: 1200px) 480px, 50vw", q: "auto:best"})}
              onLoad={event => { event.currentTarget.dataset.ready = "true"; }}
              alt=""
              loading="lazy"
              decoding="async"
              aria-hidden="true"
            />
          )}
        </ImageWrap>
      </div>

      <div className="gallery-info">
        <span
          className={selectedClass(k("cardNumber"))}
          data-builder-key={preview ? k("cardNumber") : undefined}
          onClick={select(k("cardNumber"))}
          style={toCss(styles.number, { responsive: true })}
        >
          {number}
        </span>
        <h3
          className={selectedClass(k("cardName"))}
          data-builder-key={preview ? k("cardName") : undefined}
          onClick={select(k("cardName"))}
          style={nameStyle}
        >
          {preview ? (
            name
          ) : (
            <Link to={`/product/${slug}`} state={catalogState} {...intentProps} className="gallery-name-link">
              {name}
            </Link>
          )}
        </h3>
      </div>

      <div className="product-details">
        <p
          className={`product-description ${selectedClass(k("cardDescription"))}`}
          data-builder-key={preview ? k("cardDescription") : undefined}
          onClick={select(k("cardDescription"))}
          style={toCss(styles.description, { responsive: true })}
        >
          {description}
        </p>

        {(stock === "out" || stock === "low") && <span className={`product-stock-badge is-${stock}`}>{tr(stock === "out" ? "Hết hàng" : "Còn ít")}</span>}
        <div className="product-bottom">
          <span
            className={`product-price ${selectedClass(k("cardPrice"))}`}
            data-builder-key={preview ? k("cardPrice") : undefined}
            onClick={select(k("cardPrice"))}
            style={toCss(styles.price, { responsive: true })}
          >
            {formatProductPrice(price)}
          </span>

          <div className="product-card-actions">
          {!stationaryView && <ProductViewLink {...{slug, image, styles, preview, selectedElement, onSelect}} builderKey={k("cardButton")} />}
          {!stationaryCart && <ProductCartAction id={productId} {...{stock,styles,preview}}/>}
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(ProductCard);