import { catalogPath } from "../lib/storefront-paths";
import { flushSync } from "react-dom";
import {useClassicLayout} from '../lib/storefront-layout';
import {useStorefrontTranslate, useLocale, translatePhrase} from "../lib/i18n";
import {secondaryProductImages} from "../lib/product-content";
import { sectionIsEnabled } from "../lib/page-sections";
import useStorefrontStock from '../hooks/useStorefrontStock';
import CatalogFilters from "./CatalogFilters";
import {catalogFilters,readCatalogFilters,writeCatalogFilters,filterCatalog,catalogPriceLabel,catalogFilterSettings,activeCatalogFilters} from "../lib/catalog-filters";
import CatalogLoadError from "./CatalogLoadError";
import useVisiblePlayback from "../hooks/useVisiblePlayback";
import { productNumber, productSlug, withProductIdentity } from "../lib/product-identity";
import { useLocation, useNavigate } from "react-router-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ProductCartAction from "./ProductCartAction";
import ProductViewLink from "./ProductViewLink";
import ProductCard from "./ProductCard";
import useCategories from "../hooks/useCategories";
import useProducts from "../hooks/useProducts";
import useHomeContent from "../hooks/useHomeContent";
import { toCss } from "../lib/typography";
import ProductSkeleton from "./ProductSkeleton";
import { prefetchProductDetail } from "../lib/product-navigation";
import { builderSelection } from "../lib/builder-selection";

function carouselMetrics(w, phoneCount) {
  return {
    perView: w <= 600 ? phoneCount : w <= 1000 ? 2 : 3,
    gap: w <= 768 ? 10 : w <= 1000 ? 20 : 28,
  };
}

function useCarouselMetrics(rootRef, phoneCount) {
  const [metrics, setMetrics] = useState(() =>
    typeof window === "undefined" ? { perView: 3, gap: 28 } : carouselMetrics(window.innerWidth, phoneCount),
  );

  useEffect(() => {
    const viewport = rootRef.current?.ownerDocument.defaultView || window;
    const update = () => {
      const next = carouselMetrics(viewport.innerWidth, phoneCount);
      setMetrics((prev) => (prev.perView === next.perView && prev.gap === next.gap ? prev : next));
    };
    // Trang thật: giá trị đầu đã tính từ window lúc dựng; chỉ đo lại ngay khi nằm trong khung xem trước (iframe) của Admin.
    if (viewport !== window) update();
    viewport.addEventListener("resize", update);
    return () => viewport.removeEventListener("resize", update);
  }, [rootRef, phoneCount]);

  return metrics;
}

function ProductCarousel({ products, cardStyles, preview, selectedElement, onSelect, keyMap = null, groupLayout = false, carouselSettings = {} }) {
  const tr = useStorefrontTranslate({preview});
  const classic = useClassicLayout();
  const viewRef = useRef(null);
  const { perView, gap: measuredGap } = useCarouselMetrics(viewRef, classic || Number(carouselSettings.phoneCount) === 2 ? 2 : 1);
  const gap = classic && measuredGap === 10 ? 14 : measuredGap;
  useEffect(()=>{
    const view=viewRef.current;if(!view)return;
    const measure=()=>{const image=view.querySelector('.gallery-image');if(!image)return;let y=image.offsetHeight/2,node=image;while(node&&node!==view){y+=node.offsetTop;node=node.offsetParent;}view.style.setProperty('--gallery-arrow-y',`${y}px`);};
    const observer=new ResizeObserver(measure);observer.observe(view);
    const images=view.querySelectorAll('.gallery-image');images.forEach(image=>observer.observe(image));
    return()=>observer.disconnect();
  },[products,cardStyles]);
  const dragRef = useRef(null);
  const movedRef = useRef(false);
  const indexRef = useRef(0);
  const [index, setIndex] = useState(0);
  const [animating, setAnimating] = useState(true);
  const [paused, setPaused] = useState(false);
  const [focusPaused,setFocusPaused]=useState(false);
  const [visibleIndex, setVisibleIndex] = useState(0);
  const [dragging, setDragging] = useState(false);
  const count = products.length;
  const looping = count > perView;
  const canPlay=useVisiblePlayback(viewRef,!preview&&looping&&carouselSettings.autoPlay!==false);
  const seconds=Number(carouselSettings.intervalSeconds);
  const interval=Number.isFinite(seconds)&&seconds>=1&&seconds<=30?seconds*1000:3000;
  const stationaryCart = !classic && looping && carouselSettings.stationaryCart !== false && cardStyles.cartEnabled !== false;
  const stationary = !classic && looping && carouselSettings.stationaryView !== false;
  const slideMs = Math.min(1400, Math.max(150, Number(carouselSettings.slideMs) || 800));
  const pad = Math.max(perView, 1);
  const stockIndex = looping ? index % Math.max(1, count) : 0;
  const stockStart = Math.floor(stockIndex / 40) * 40;
  const carouselStock = useStorefrontStock(products.slice(stockStart, stockStart + 48).map(product => product.id), !preview);
  const clones = [];
  if (looping) {
    while (clones.length < pad) clones.push(...products);
  }
  const slides = looping ? [...products, ...clones.slice(0, pad)] : products;

  // Follow the cards actually in view, even if a transition is interrupted or
  // skips several slides. The observer only runs as a card crosses halfway.
  useEffect(() => {
    const view = viewRef.current;
    if (!view || !looping || !window.IntersectionObserver) return;
    const slides = view.querySelectorAll(".gallery-slide");
    const inView = new Set();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const position = Number(entry.target.dataset.slide);
        if (entry.intersectionRatio >= 0.5) inView.add(position);
        else inView.delete(position);
      }
      if (inView.size) setVisibleIndex(Math.min(...inView));
    }, { root: view, threshold: 0.5 });
    slides.forEach(slide => observer.observe(slide));
    return () => observer.disconnect();
  }, [looping, count, perView, products]);
  const activeIndex = looping && window.IntersectionObserver ? visibleIndex : index;

  // IntersectionObserver can arrive a frame late. Resolve the actual slot at
  // activation, before the link or cart button receives the bubbling click.
  function syncFixedActions() {
    const view = viewRef.current;
    const track = view?.querySelector(".gallery-track");
    if (!track || preview) return;
    const step = track.firstElementChild.getBoundingClientRect().width + gap;
    const offset = view.getBoundingClientRect().left - track.getBoundingClientRect().left;
    const current = Math.max(0, Math.min(count, Math.round(offset / step)));
    if (current !== activeIndex) flushSync(() => setVisibleIndex(current));
  }

  const setSlide = useCallback((next) => {
    indexRef.current = next;
    setIndex(next);
  }, []);

  const stepSize = useCallback(() => {
    const view = viewRef.current;
    if (!view) return 240;
    return (view.clientWidth - (perView - 1) * gap) / perView + gap;
  }, [perView, gap]);

  const goNext = useCallback(() => {
    // Wait for the cloned end slides to reset before accepting another step.
    if (indexRef.current >= count) return;
    setAnimating(true);
    setSlide(indexRef.current + 1);
  }, [count, setSlide]);

  const goPrev = useCallback(() => {
    if (indexRef.current > 0) {
      setAnimating(true);
      setSlide(indexRef.current - 1);
      return;
    }
    setAnimating(false);
    setSlide(count);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setAnimating(true);
        setSlide(count - 1);
      });
    });
  }, [count, setSlide]);

  const layoutKey = `${count}:${perView}`;
  const [previousLayoutKey, setPreviousLayoutKey] = useState(layoutKey);
  if (previousLayoutKey !== layoutKey) {
    setPreviousLayoutKey(layoutKey);
    setAnimating(false);
    setIndex(0);
    setVisibleIndex(0);
  }
  useEffect(() => {
    indexRef.current = 0;
    const id = window.requestAnimationFrame(() => setAnimating(true));
    return () => window.cancelAnimationFrame(id);
  }, [layoutKey]);

  useEffect(() => {
    if (!canPlay || paused || focusPaused || dragging) return undefined;
    const id = window.setInterval(goNext, interval);
    return () => window.clearInterval(id);
  }, [canPlay, paused, focusPaused, dragging, count, perView, goNext, interval]);

  useEffect(() => {
    if (!looping || index < count) return undefined;
    const id = window.setTimeout(() => {
      setAnimating(false);
      setSlide(0);
    }, slideMs + 20);
    return () => window.clearTimeout(id);
  }, [index, looping, count, setSlide, slideMs]);

  useEffect(() => {
    const el = viewRef.current;
    if (!el || !looping) return undefined;

    const track = el.querySelector(".gallery-track");
    let frame = 0;
    const resetDrag = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      track.style.removeProperty("--drag-offset");
    };
    const start = (e) => {
      if (dragRef.current || (e.pointerType === "mouse" && e.button !== 0)) return;
      movedRef.current = false;
      if (e.target.closest(".gallery-dots, .gallery-nav, .gallery-fixed-links")) return;
      dragRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId, threshold: Math.min(48, stepSize() * 0.12) };
      setPaused(true);
    };

    const move = (e) => {
      const drag = dragRef.current;
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!movedRef.current) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
        if (Math.abs(dy) >= Math.abs(dx)) { cancel(); return; }
        movedRef.current = true;
        setDragging(true);
      }
      e.preventDefault();
      drag.offset = dx;
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        track.style.setProperty("--drag-offset", `${drag.offset}px`);
      });
    };

    const end = (e) => {
      const drag = dragRef.current;
      if (!drag || drag.id !== e.pointerId) return;
      const dx = movedRef.current ? e.clientX - drag.x : 0;
      dragRef.current = null;
      setDragging(false);
      resetDrag();
      setPaused(false);
      const { threshold } = drag;
      if (dx <= -threshold) goNext();
      else if (dx >= threshold) goPrev();
    };

    const cancel = (event) => {
      if (event && dragRef.current?.id !== event.pointerId) return;
      dragRef.current = null;
      movedRef.current = false;
      setDragging(false);
      resetDrag();
      setPaused(false);
    };

    el.addEventListener("pointerdown", start);
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", cancel);
    return () => {
      resetDrag();
      dragRef.current = null;
      el.removeEventListener("pointerdown", start);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [looping, count, perView, goNext, goPrev, stepSize]);

  const slideWidth = `calc((100% - ${(perView - 1) * gap}px) / ${perView})`;
  const offset = `calc(${index} * (-1 * (${slideWidth} + ${gap}px)) + var(--drag-offset, 0px))`;

  return (
    <div
      className={`gallery-viewport${dragging ? " is-dragging" : ""}`}
      ref={viewRef}
      onFocusCapture={()=>setFocusPaused(true)}
      onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocusPaused(false);}}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => { if (!dragRef.current) setPaused(false); }}
      onDragStart={(e) => e.preventDefault()}
      onClickCapture={(e) => {
        if (!movedRef.current || e.detail === 0 || e.target.closest(".gallery-fixed-links")) return;
        e.preventDefault();
        e.stopPropagation();
        movedRef.current = false;
      }}
    >
      {looping && (
        <button type="button" className="gallery-nav prev" aria-label={tr("Sản phẩm trước")} onClick={goPrev}>
          ‹
        </button>
      )}
      <div
        className={`gallery-track${animating && !dragging ? " is-animating" : ""}`}
        style={{ gap, transitionDuration: animating && !dragging ? `${slideMs}ms` : undefined, transform: `translateX(${offset})` }}
      >
{slides.map((product, i) => (
          <div
            className="gallery-slide"
            style={{ width: slideWidth }}
            data-slide={i}
            inert={i < activeIndex || i >= activeIndex + perView}
            key={`${product.id}-${i}`}
          >
            <ProductCard productId={product.id} stock={carouselStock[product.id]}
              image={product.image}
              stationaryView={stationary}
              stationaryCart={stationaryCart}
              imageSizes={perView === 1 ? "100vw" : undefined}
              secondaryImage={cardSecondaryImage(product)}
              number={productNumber(product, products)}
              name={product.name}
              description={product.shoppingGuide?.trim()||product.description}
              price={product.price}
              slug={productSlug(product, products)}
              styles={cardStyles}
              preview={preview}
              selectedElement={selectedElement}
              onSelect={onSelect}
              keyMap={keyMap}
              groupLayout={groupLayout}
            />
          </div>
        ))}
      </div>

      {(stationary || stationaryCart) && <div className="gallery-fixed-links" onClickCapture={syncFixedActions} style={{
        gridTemplateColumns: `repeat(${perView}, minmax(0, 1fr))`, gap,
        "--view-width": `${cardStyles.desktopActions?.buttonWidth ?? 104}px`,
        "--view-bg": cardStyles.desktopActions?.background,
        "--view-fg": cardStyles.desktopActions?.color,
        "--view-size": cardStyles.desktopActions?.fontSize != null ? `${cardStyles.desktopActions.fontSize}px` : undefined,
        "--view-radius": cardStyles.desktopActions?.radius != null ? `${cardStyles.desktopActions.radius}px` : undefined,
      }}>
        {Array.from({length: perView}, (_, slot) => {
          const product = products[(activeIndex + slot) % count];
          const viewLink = <ProductViewLink key={slot} slug={productSlug(product, products)} image={product.image}
            styles={cardStyles} builderKey={keyMap?.cardButton || "cardButton"} {...{preview, selectedElement, onSelect}} />;
          if (!stationaryCart) return viewLink;
          return <div className="carousel-slot-actions" key={slot}>{stationary && viewLink}<ProductCartAction id={product.id} name={product.name} stock={carouselStock[product.id]} styles={cardStyles} preview={preview}/></div>;
        })}
      </div>}
      {looping && (
        <button type="button" className="gallery-nav next" aria-label={tr("Sản phẩm sau")} onClick={goNext}>
          ›
        </button>
      )}

      {looping && (
        <div className="gallery-dots" role="group" aria-label={tr("Chọn sản phẩm")}>
          {products.map((product, i) => (
            <button
              key={product.id}
              aria-label={`${tr("Xem")} ${product.name}`}
              aria-pressed={i === index % count}
              type="button"
              className={i === index % count ? "is-active" : ""}
              onClick={() => {
                setAnimating(true);
                setSlide(i);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Collection({
  preview = false,
  previewData = null,
  selectedElement = "",
  onSelect,
  sampleProducts = null,
  /** Loại trừ sản phẩm hiện tại (trang chi tiết → "Sản phẩm khác") */
  excludeId = null,
  /** Ghi đè tiêu đề khi dùng làm block liên quan */
  forceLabel = null,
  forceTitle = null,
  forceHighlight = null,
  /** Tiêu đề 1 ô (xuống dòng bằng \n) + đổi màu N ký tự cuối */
  singleTitle = false,
  titleAccent = null,
  /** Kiểu riêng khi dùng làm "Sản phẩm khác" (không đụng tới Collection ở trang chủ) */
  headStylesOverride = null,
  cardStylesOverride = null,
  /** Đổi key khi chọn trong builder (colTitle → relTitle, cardName → relName...) */
  keyMap = null,
  /** class thêm (vd: related products dưới chi tiết) */
  className = "",
}) {
  const tr = useStorefrontTranslate({preview});
  const { products: liveProducts, loading, error, retry } = useProducts({ enabled: !preview });
  const catalogReady = !preview && !loading && !error && liveProducts.length > 0;
  const collectionRef = useRef(null);
  useEffect(() => {
    const node = collectionRef.current;
    if (!catalogReady || !node || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        prefetchProductDetail();
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [catalogReady]);
  const liveHome = useHomeContent();
  const { categories } = useCategories();
  const locale = useLocale();
  const [localFilters,setLocalFilters]=useState(()=>catalogFilters());
  const location=useLocation(),navigate=useNavigate();
  const homeLoading=!preview && !liveHome.shellReady && liveHome.loading!==false;
  const home=preview&&previewData?previewData:liveHome||{};
  const filterSettings=catalogFilterSettings(home.collectionStyles?.filters);
  const filtering=filterSettings.enabled!==false&&!excludeId&&!headStylesOverride;
  const savedFilters=preview||excludeId?localFilters:readCatalogFilters(location.search);
  const showCategories=sectionIsEnabled(preview ? home : liveHome,"categories");
  const selectedCategory = categories.find(item => item.id === savedFilters.category)
    || categories.find(item => item.urlKey === savedFilters.category);
  const categoryId = selectedCategory?.id || savedFilters.category;
  const canonicalCategory = selectedCategory?.urlKey;
  useEffect(() => {
    if (preview || excludeId || !canonicalCategory || savedFilters.category === canonicalCategory) return;
    const params = new URLSearchParams(location.search);
    params.set("category", canonicalCategory);
    navigate(catalogPath(params), { replace: true, state: { keepScroll: true } });
  }, [canonicalCategory, savedFilters.category, preview, excludeId, location.search, navigate]);
  const changeFilters=next=>{
    const normalized=catalogFilters(next);
    if(preview||excludeId){setLocalFilters(normalized);return;}
    const item = categories.find(c => c.id === normalized.category);
    if (item?.urlKey) normalized.category = item.urlKey;
    navigate(catalogPath(writeCatalogFilters(location.search,normalized)),{replace:true,preventScrollReset:true,state:{keepScroll:true}});
  };
  const setCategoryId=id=>changeFilters({...savedFilters,category:id,page:1});
  const rawProducts=preview?sampleProducts||[]:liveProducts;
  const availableProducts=excludeId?rawProducts.filter(product=>product.id!==excludeId&&product.slug!==excludeId):rawProducts;
  const catalog=withProductIdentity(availableProducts);
  const effectiveFilters=filtering?catalogFilters({...savedFilters,category:categoryId,...(filterSettings.showPrice===false?{min:'',max:'',price:'all'}:{}),...(filterSettings.showVolume===false?{volume:''}:{})}):catalogFilters({category:categoryId,q:savedFilters.q});
  const products=filterCatalog(catalog,effectiveFilters,categories);
  const requestedView=savedFilters.view==='auto'?(filterSettings.layout||'auto'):savedFilters.view;
  const grid=filtering&&(requestedView==='grid'||(requestedView==='auto'&&(activeCatalogFilters(effectiveFilters)>0||availableProducts.length>12)));
  const pageSize=Math.max(4,Math.min(48,Number.parseInt(filterSettings.pageSize,10)||12));
  const pageCount=Math.max(1,Math.ceil(products.length/pageSize)),page=Math.min(savedFilters.page,pageCount);
  const pageProducts=products.slice((page-1)*pageSize,page*pageSize);
  const stock=useStorefrontStock(pageProducts.map(product=>product.id),!preview&&grid);
  const displayProducts=products.map(product=>({...product,price:catalogPriceLabel(product,filterSettings)}));

  // Không có chữ mặc định: chờ dữ liệu Firebase tải xong rồi mới hiện (tránh nháy dữ liệu cũ)
  const pick = (forced, own, hint) => {
    if (homeLoading) return "";
    const text = forced ?? own ?? "";
    return text || (preview ? hint : "");
  };
  const collectionLabel = pick(forceLabel, home.collectionLabel, "Nhãn nhỏ");
  const collectionTitle = pick(forceTitle, home.collectionTitle, "Tiêu đề dòng 1");
  const collectionHighlight = pick(forceHighlight, home.collectionHighlight, "Tiêu đề dòng 2");

  const headStyles = headStylesOverride || home.collectionStyles || {};
  const rawCardStyles = cardStylesOverride || home.productCardStyles;
  const navCartEnabled = home.navStyles?.cart?.enabled !== false;
  const navCartLabel = home.navStyles?.cart?.copy?.add || "";
  const cardStyles = useMemo(() => {
    const base = rawCardStyles || {};
    return {
      ...base,
      cartEnabled: base.cartEnabled !== false && navCartEnabled,
      cartPending: !preview && Boolean(liveHome.loading || liveHome.error),
      cartLabel: navCartLabel || base.cartLabel,
    };
  }, [rawCardStyles, navCartEnabled, navCartLabel, preview, liveHome.loading, liveHome.error]);
  const k = (name) => keyMap?.[name] || name;
  const isRelated = !!headStylesOverride;

  const alignSelfMap = { left: "flex-start", center: "center", right: "flex-end" };
  const labelAlign = headStyles.label?.textAlign || "left";

  const { select, selectedClass } = builderSelection(preview, selectedElement, onSelect);

  /* Tiêu đề 1 ô: giữ xuống dòng, đổi màu N ký tự cuối (không tính \n) */
  const renderTitle = () => {
    const count = Number(titleAccent?.count) || 0;
    if (!singleTitle || count <= 0) return collectionTitle;
    const chars = Array.from(collectionTitle);
    let seen = 0;
    let cut = chars.length;
    while (cut > 0 && seen < count) {
      cut -= 1;
      if (chars[cut] !== "\n") seen += 1;
    }
    return (
      <>
        {chars.slice(0, cut).join("")}
        <span style={{ color: titleAccent?.color || "#e2678f" }}>
          {chars.slice(cut).join("")}
        </span>
      </>
    );
  };

  const classic = useClassicLayout();
  const homePink = !classic && !isRelated;
  const sectionStyle = isRelated
    ? toCss(headStyles.section, { responsive: true })
    : homePink ? {"--collection-blush": headStyles.palette?.middle, "--collection-petal": headStyles.palette?.bottom} : undefined;
  const headerStyle = isRelated
    ? toCss(headStyles.header, { responsive: true })
    : undefined;

  const card=product=><ProductCard productId={product.id} image={product.image} secondaryImage={cardSecondaryImage(product)} number={productNumber(product,catalog)} name={product.name} description={product.description} price={catalogPriceLabel(product,filterSettings)} slug={productSlug(product,catalog)} styles={cardStyles} preview={preview} selectedElement={selectedElement} onSelect={onSelect} keyMap={keyMap} groupLayout stock={stock[product.id]}/>;
  return (
    <section
      className={`collection ${preview ? "collection--preview" : ""} ${className} ${selectedClass(k("colSection"))}`.trim()}
      ref={collectionRef}
      id={preview || excludeId ? undefined : "shop"}
      data-home-pink={homePink || undefined}
      style={sectionStyle}
      data-builder-key={preview && isRelated ? k("colSection") : undefined}
      onClick={isRelated ? select(k("colSection")) : undefined}
    >
      {/* HEADER */}
      <div
        className={`collection-header ${selectedClass(k("colHeader"))}`.trim()}
        style={headerStyle}
        data-builder-key={preview && isRelated ? k("colHeader") : undefined}
        onClick={isRelated ? select(k("colHeader")) : undefined}
      >
        {((Boolean(collectionLabel) && (isRelated || headStyles.label?.enabled === true)) ||
          (preview && selectedElement === k("colLabel"))) && (
          <p
            className={`collection-label ${selectedClass(k("colLabel"))}`}
            data-builder-key={preview ? k("colLabel") : undefined}
            onClick={select(k("colLabel"))}
            style={{
              ...toCss(headStyles.label, { responsive: true }),
              ...(Number(headStyles.label?.marginTop) < 0 ? { marginTop: "0px" } : {}),
              textAlign: labelAlign,
              alignSelf: alignSelfMap[labelAlign] || "flex-start",
              ...(preview && !isRelated && headStyles.label?.enabled !== true ? { opacity: 0.42 } : {}),
            }}
          >
            {collectionLabel || "Products"}
          </p>
        )}

        <h2>
          <span
            className={`collection-title-line ${selectedClass(k("colTitle"))}`}
            data-builder-key={preview ? k("colTitle") : undefined}
            onClick={select(k("colTitle"))}
            style={{
              textAlign: "center",
              ...toCss(headStyles.title, { responsive: true }),
            }}
          >
            {renderTitle()}
          </span>

          {!singleTitle && (
            <span
              className={`collection-title-line ${selectedClass(k("colHighlight"))}`}
              data-builder-key={preview ? k("colHighlight") : undefined}
              onClick={select(k("colHighlight"))}
              style={{
                textAlign: "center",
                ...toCss(headStyles.highlight, { responsive: true }),
              }}
            >
              {collectionHighlight}
            </span>
          )}
        </h2>
      </div>

      {filtering && <CatalogFilters value={effectiveFilters} activeView={grid?'grid':'carousel'} settings={filterSettings} onApply={changeFilters}/>}
      {showCategories && !isRelated && categories.length > 0 && (
        <nav className="collection-categories" aria-label={tr("Danh mục sản phẩm")}>
          <button type="button" aria-pressed={filtering ? !effectiveFilters.category : !categoryId} onClick={() => filtering ? changeFilters({ ...savedFilters, category: "", page: 1 }) : setCategoryId("")}>{translatePhrase("Tất cả", preview ? "vi" : locale)}</button>
          {categories.map((category) => <button type="button" key={category.id} aria-pressed={filtering ? effectiveFilters.category === category.id : categoryId === category.id} onClick={() => filtering ? changeFilters({ ...savedFilters, category: category.id, page: 1 }) : setCategoryId(category.id)}>{category.name}</button>)}
        </nav>
      )}
      {!preview && !isRelated && effectiveFilters.q && (
        <div className="catalog-search-active" role="status">
          <span>{tr("Đang tìm:")} <strong>“{effectiveFilters.q}”</strong> · {tr("{{count}} sản phẩm").replace("{{count}}",products.length)}</span>
          <button type="button" onClick={() => changeFilters({ ...savedFilters, q: "", page: 1 })}>{tr("Xóa tìm kiếm")} ×</button>
        </div>
      )}
      {/* PRODUCTS */}
      {!preview && error ? (
        <CatalogLoadError value={headStyles.loadError || home.productDetailStyles?.loadError} onRetry={retry}/>
      ) : !preview && loading ? (
        <ProductSkeleton count={3} phoneColumns={grid || Number(home.collectionStyles?.carousel?.phoneCount) === 2 ? 2 : 1} />
      ) : grid ? (
        <div className="catalog-product-grid">{pageProducts.map(product=><div key={product.id}>{card(product)}</div>)}</div>
      ) : (
        <ProductCarousel
          key={JSON.stringify(effectiveFilters)}
          products={displayProducts}
          cardStyles={cardStyles}
          carouselSettings={home.collectionStyles?.carousel || {}}
          preview={preview}
          selectedElement={selectedElement}
          onSelect={onSelect}
          keyMap={keyMap}
          groupLayout
        />
      )}

      {!preview && !loading && !error && grid && pageCount>1 && <nav className="catalog-pagination" aria-label={filterSettings.pageLabel.replace('{page}',page).replace('{pages}',pageCount)}><button type="button" disabled={page===1} onClick={()=>changeFilters({...savedFilters,page:page-1})}>{filterSettings.previousLabel}</button><span role="status">{filterSettings.pageLabel.replace('{page}',page).replace('{pages}',pageCount)}</span><button type="button" disabled={page===pageCount} onClick={()=>changeFilters({...savedFilters,page:page+1})}>{filterSettings.nextLabel}</button></nav>}
      {!preview && !loading && !error && products.length === 0 && (
        <p
          style={{
            textAlign: "center",
            position: "relative",
            zIndex: 2,
            opacity: 0.6,
          }}
        >
          {tr(filtering&&catalog.length?filterSettings.emptyLabel:categoryId?"Danh mục này chưa có sản phẩm.":"Sản phẩm sẽ sớm được cập nhật.")}
        </p>
      )}
    </section>
  );
}

export default Collection;

function cardSecondaryImage(product) {
  return [...secondaryProductImages(product), product.images?.[1]]
    .find(src => typeof src === "string" && src.trim() && src.trim() !== product.image?.trim())?.trim() || "";
}
