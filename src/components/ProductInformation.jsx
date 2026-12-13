import { watchGlassTabs } from "../lib/glass-surfaces";
import { createPortal } from "react-dom";
import { useEffect, useId, useRef, useState } from "react";
import ProductImageLightbox from "./ProductImageLightbox";
import ProductContent from "./ProductContent";
import { informationMediaShadow, informationTabSettings, isLongSpecification } from "../lib/product-information";
import { groupedProductSections, isProductContentGroupVisible, normalizeProductBlockText, PRODUCT_CONTENT_GROUPS } from "../lib/product-content";
import { responsiveImage } from "../lib/image-cdn";
import { toCss } from "../lib/typography";
import { useLocale, useStorefrontTranslate } from "../lib/i18n";

const tabKeys = {
  description: "pdTabDescription",
  specifications: "pdTabSpecifications",
  usage: "pdTabUsage",
};

function InformationImage({ src, alt, imageName, preview, selectedClass, onSelect, forceLoading = false, steady = false }) {
  const tr = useStorefrontTranslate({preview});
  const [state, setState] = useState("loading");
  const [open, setOpen] = useState(null);
  const imgRef = useRef(null);
  const touchInput = useRef(false);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setState("ready");
    }
  }, [src]);

  const effectiveState = forceLoading ? "loading" : state;

  return (
    <div
      className={`product-information-image ${selectedClass("pdInfoMedia")}`}
      data-image-state={effectiveState}
      data-image-reveal=""
      data-steady-image={steady ? "" : undefined}
      data-builder-key={preview ? "pdInfoMedia" : undefined}
      onClick={preview ? onSelect("pdInfoMedia") : undefined}
      aria-busy={effectiveState === "loading" ? "true" : undefined}
    >
      {effectiveState === "error" ? (
        <p>Chưa tải được ảnh.</p>
      ) : (
        <img
          ref={imgRef}
          {...responsiveImage(src, { width: 1920, widths: [480, 960, 1440, 1920], sizes: "(max-width: 768px) 100vw, 75vw" })}
          alt={alt}
          loading={steady ? "eager" : "lazy"}
          decoding="async"
          width={1920}
          height={1280}
          onLoad={() => setState("ready")}
          onError={() => setState("error")}
        />
      )}
      {!preview && effectiveState === "ready" && (
        <button type="button" className="product-information-zoom" aria-label={`${tr("Xem ảnh lớn")}: ${imageName}`}
          aria-haspopup="dialog"
          onPointerDown={(event) => { touchInput.current = event.pointerType === "touch"; }}
          onClick={(event) => {
            const image = imgRef.current;
            const box = image.getBoundingClientRect();
            const fromTouch = event.nativeEvent.pointerType === "touch" ||
              (event.detail > 0 && touchInput.current);
            touchInput.current = false;
            const fit = getComputedStyle(image).objectFit;
            const scale = fit === "contain"
              ? Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight)
              : Math.max(box.width / image.naturalWidth, box.height / image.naturalHeight);
            const width = fit === "fill" ? box.width : image.naturalWidth * scale;
            const height = fit === "fill" ? box.height : image.naturalHeight * scale;
            setOpen({
              point: fromTouch ? {
                x: Math.min(1, Math.max(0, 0.5 + (event.clientX - box.left - box.width / 2) / width)),
                y: Math.min(1, Math.max(0, 0.5 + (event.clientY - box.top - box.height / 2) / height)),
              } : null,
            });
          }} />
      )}
      {open && createPortal(<ProductImageLightbox imageActions initialPoint={open.point} src={src} name={imageName} onClose={() => setOpen(null)} />, document.body)}
    </div>
  );
}

// Trong Admin, bấm vào tiêu đề / nội dung / khung chú thích báo cho bảng chỉnh biết đang chọn phần nào.
function announceCaptionSub(sub) {
  window.__ororaPendingCaptionSub = sub;
  window.dispatchEvent(new CustomEvent("orora:info-caption-sub", { detail: sub }));
}

function captionPartClick(preview, select, sub) {
  if (!preview) return undefined;
  return (event) => {
    announceCaptionSub(sub);
    select("pdInfoCaption")(event);
  };
}

function captionBoxClick(preview, select) {
  if (!preview) return undefined;
  return (event) => {
    if (event.target === event.currentTarget) announceCaptionSub("box");
    select("pdInfoCaption")(event);
  };
}

// Một dòng thông số (tab Thông số, khi không có ảnh): nhãn bên trái, giá trị bên phải.
function SpecificationRow({ section, preview, select, selectedClass, tr, captionTitleCss, captionBodyCss }) {
  const className = [
    "product-detail-row",
    isLongSpecification(section) ? " product-detail-row--long" : "",
    section.title?.trim() ? "" : " product-detail-row--unlabeled",
    ` ${selectedClass("pdInfoCaption")}`,
  ].join("").trim();
  return (
    <div
      className={className}
      data-builder-key={preview ? "pdInfoCaption" : undefined}
      onClick={preview ? select("pdInfoCaption") : undefined}
    >
      {section.title?.trim() && (
        <span style={captionTitleCss} onClick={captionPartClick(preview, select, "title")}>
          {tr(section.title)}
        </span>
      )}
      <div className="product-detail-value" style={captionBodyCss} onClick={captionPartClick(preview, select, "body")}>
        <ProductContent text={tr(normalizeProductBlockText(section.content))} />
      </div>
    </div>
  );
}

// Một khối nội dung (mô tả / hướng dẫn, hoặc thông số có ảnh): ảnh và chú thích.
function InformationCopyBlock({
  section,
  index,
  groupKey,
  group,
  hasImages,
  captionEffect,
  replayingSkeleton,
  preview,
  select,
  selectedClass,
  tr,
  captionTitleCss,
  captionBodyCss,
}) {
  const locale = useLocale();
  const localized = !preview && (locale === "en" || locale === "ja");
  const artwork = localized && (locale === "ja" ? section.imageJa : section.imageEn);
  const useText = localized && section.vietnameseArtwork && section.imageAlt?.trim() && !artwork;
  const image = useText ? "" : artwork || section.image?.trim?.();
  const title = section.title?.trim();
  const groupName = PRODUCT_CONTENT_GROUPS[groupKey];
  const showTitle = title && title.toLocaleLowerCase("vi") !== groupName.toLocaleLowerCase("vi");
  const showCaption = section.showText !== false && Boolean(showTitle || section.content?.trim());
  const effect = image && captionEffect !== "none" ? captionEffect : undefined;
  return (
    <div className="product-information-copy">
      {image && (
        <InformationImage
          key={image}
          src={image}
          alt={section.imageAlt?.trim() || (showTitle ? tr(title) : "")}
          imageName={section.imageAlt?.trim() || (showTitle ? tr(title) : `${tr(groupName)} · ${tr("Ảnh")} ${index + 1}`)}
          preview={preview}
          selectedClass={selectedClass}
          onSelect={select}
          steady={!preview && index === group.findIndex((item) => item.image?.trim?.())}
          forceLoading={replayingSkeleton}
        />
      )}
      {!showCaption && localized && (image || useText) && section.imageAlt?.trim() &&
        <p className="product-information-media-text" style={captionBodyCss}>{section.imageAlt}</p>}
      {showCaption && (
        <div
          className={`${hasImages ? "product-information-media-text" : ""} ${selectedClass("pdInfoCaption")}`.trim()}
          data-text-effect={effect}
          data-builder-key={preview ? "pdInfoCaption" : undefined}
          onClick={captionBoxClick(preview, select)}
        >
          {showTitle && (
            <h3 style={captionTitleCss} onClick={captionPartClick(preview, select, "title")}>
              {tr(title)}
            </h3>
          )}
          {section.content?.trim() && (
            <div
              className="product-section-content"
              style={captionBodyCss}
              onClick={captionPartClick(preview, select, "body")}
            >
              <ProductContent text={tr(normalizeProductBlockText(section.content))} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function ProductInformation({
  sections,
  visibility,
  preview,
  select = () => () => {},
  selectedClass = () => "",
  textProps = () => ({}),
  settings = {},
}) {
  const tr = useStorefrontTranslate({ preview });
  const groups = groupedProductSections(sections);
  const id = useId();
  const config = informationTabSettings(settings);
  const [active, setActive] = useState(config.defaultTab);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [replayTick, setReplayTick] = useState(0);
  const [replayingSkeleton, setReplayingSkeleton] = useState(false);
  const keys = Object.keys(PRODUCT_CONTENT_GROUPS).filter((key) =>
    preview ? visibility?.[key] !== false : isProductContentGroupVisible(visibility, key),
  );
  const selected = keys.includes(active) ? active : keys[0];
  const panel = useRef(null);

  const selectTab = (nextKey) => {
    if (nextKey !== selected) setTabSwitches((count) => count + 1);
    setActive(nextKey);
  };

  useEffect(() => {
    if (!preview) return;
    let timer = 0;
    const onReplay = () => {
      window.clearTimeout(timer);
      setTabSwitches((count) => count + 1);
      setReplayingSkeleton(true);
      setReplayTick((tick) => tick + 1);
      timer = window.setTimeout(() => {
        setReplayingSkeleton(false);
        setReplayTick((tick) => tick + 1);
      }, 750);
    };
    window.addEventListener("orora:replay-info-motion", onReplay);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("orora:replay-info-motion", onReplay);
    };
  }, [preview]);

  useEffect(() => {
    const root = panel.current;
    if (!root) return;
    const targets = [...root.querySelectorAll("[data-text-effect], [data-image-reveal]")];
    if (!targets.length) return;
    if (!window.IntersectionObserver || preview) {
      targets.forEach((element) => {
        element.dataset.revealed = "true";
      });
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          target.dataset.revealed = "true";
          observer.unobserve(target);
        }
      },
      { threshold: 0.05 },
    );
    targets.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [sections, selected, preview, replayTick]);

  if (!selected) return null;

  const handleKey = (event) => {
    const current = keys.indexOf(selected);
    const next =
      event.key === "ArrowRight"
        ? (current + 1) % keys.length
        : event.key === "ArrowLeft"
          ? (current + keys.length - 1) % keys.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? keys.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    selectTab(keys[next]);
    event.currentTarget.parentElement.querySelectorAll('[role="tab"]')[next]?.focus({ preventScroll: true });
  };

  const captionTitleCss = toCss(config.captionTitleStyle, { responsive: true });
  const captionBodyCss = toCss(config.captionStyle, { responsive: true });
  const captionProps = { preview, select, selectedClass, tr, captionTitleCss, captionBodyCss };
  const containerVars = {
    "--spec-columns": config.specColumns,
    "--spec-radius": `${config.cardRadius}px`,
    "--info-img-ratio": "3 / 2",
    "--info-img-fit": config.imageFit,
    "--info-img-radius": `${config.imageRadius}px`,
    "--info-img-border-w": `${config.imageBorderWidth}px`,
    "--info-img-border-color": config.imageBorderColor,
    "--info-img-bg": config.imageBg,
    "--info-img-shadow": informationMediaShadow(config.imageShadow),
    "--info-block-gap": `${config.blockGap}px`,
    "--info-caption-bg": config.captionBg,
    "--info-caption-border-w": `${config.captionBorderWidth}px`,
    "--info-caption-border-color": config.captionBorderColor,
    "--info-caption-radius": `${config.captionRadius}px`,
    "--info-caption-px": `${config.captionPaddingX}px`,
    "--info-caption-py": `${config.captionPaddingY}px`,
    "--info-caption-align": config.captionAlign,
    "--info-skeleton-base": config.skeletonBaseColor,
    "--info-skeleton-highlight": config.skeletonHighlightColor,
    "--info-motion-ms": `${config.motionDuration}ms`,
    ...(config.tabBarBg ? { "--info-tab-bar-bg": config.tabBarBg } : {}),
    ...(config.tabActiveBg ? { "--info-tab-active-bg": config.tabActiveBg } : {}),
    ...(config.tabActiveColor ? { "--info-tab-active-color": config.tabActiveColor } : {}),
    ...(config.tabInactiveColor ? { "--info-tab-inactive-color": config.tabInactiveColor } : {}),
  };

  return (
    <div
      className="product-detail-sections product-information"
      aria-label={tr("Thông tin chi tiết sản phẩm")}
      data-skeleton-effect={config.skeletonEffect}
      data-tab-transition={config.tabTransition}
      data-reveal-effect={config.revealEffect}
      style={containerVars}
    >
      <div
        ref={watchGlassTabs}
        className="product-information-nav"
        data-tab-count={keys.length}
        role="tablist"
        aria-label={tr("Nội dung sản phẩm")}
      >
        {keys.map((key) => (
          <button
            type="button"
            role="tab"
            key={key}
            id={`${id}-tab-${key}`}
            aria-selected={selected === key}
            aria-controls={`${id}-${key}`}
            tabIndex={selected === key ? 0 : -1}
            onClickCapture={() => selectTab(key)}
            onKeyDown={handleKey}
          >
            <strong {...textProps(tabKeys[key], "navigation")}>{tr(config.labels[key])}</strong>
          </button>
        ))}
      </div>
      {keys.map((key) => {
        const hasImages = groups[key].some((section) => section.image?.trim?.());
        return (
          <section
            key={key}
            ref={selected === key ? panel : null}
            id={`${id}-${key}`}
            data-content-group={key}
            role="tabpanel"
            hidden={selected !== key}
            aria-labelledby={`${id}-tab-${key}`}
            tabIndex={0}
            className="product-section product-information-section"
          >
            {selected === key && (
              <div
                key={`${key}-body-${replayTick}`}
                className={`product-information-panel-body${tabSwitches > 0 ? " is-tab-switching" : ""}`}
              >
                {!groups[key].length && <p className="product-information-empty">{tr(config.emptyText)}</p>}
                {groups[key].length > 0 && (
                  <div
                    className={
                      hasImages
                        ? "product-information-media"
                        : key === "specifications"
                          ? "product-specification-grid"
                          : "product-information-prose"
                    }
                  >
                    {groups[key].map((section, index) =>
                      !hasImages && key === "specifications" ? (
                        <SpecificationRow key={section.id || index} section={section} {...captionProps} />
                      ) : (
                        <InformationCopyBlock
                          key={section.id || index}
                          section={section}
                          index={index}
                          groupKey={key}
                          group={groups[key]}
                          hasImages={hasImages}
                          captionEffect={config.captionEffect}
                          replayingSkeleton={replayingSkeleton}
                          {...captionProps}
                        />
                      ),
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
