import { Link } from "react-router-dom";
import { sectionLink } from "../lib/storefront-paths";
import {useClassicLayout, heroSecondaryColor, heroAccentStyle} from '../lib/storefront-layout';
import {navigationLabel,useLocale} from "../lib/i18n";
import useVisiblePlayback from "../hooks/useVisiblePlayback";
import ButtonIcon from "./ButtonIcon";
import useHeroFonts from "../hooks/useHeroFonts";
import {toCss} from "../lib/typography";
import {heroImageSources} from "../lib/image-cdn";
import { useEffect, useRef, useState } from "react";
import useHomeContent from "../hooks/useHomeContent";
import { builderSelection } from "../lib/builder-selection";

function Hero({
  preview = false,
  previewData = null,
  selectedElement = "",
  onSelect,
}) {
  const section = useRef(null);
  const playing = useVisiblePlayback(section,!preview, {initiallyVisible:true, threshold:0});
  const classic = useClassicLayout();
  const locale=useLocale();
  const Action = preview ? "a" : Link;
  const actionProps = href => preview ? {} : { to: sectionLink(href) };
  const label=value=>preview?value:navigationLabel(value,locale);
  const live = useHomeContent();
  const c = preview && previewData ? previewData : live;

  const words = Array.isArray(c.heroRotator) ? c.heroRotator : [];
  const cards = Array.isArray(c.heroGlassCards) ? c.heroGlassCards.filter((card) => card && typeof card.text === "string" && card.text.trim()) : [];

  const [reducedMotion, setReducedMotion] = useState(() =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    preference.addEventListener("change", update);
    update();
    return () => preference.removeEventListener("change", update);
  }, []);
  const [i, setI] = useState(0);
  const [paintedImage,setPaintedImage]=useState("");
  const fontState=useHeroFonts(section);
  const hs=c.heroStyles||{};
  const accent = toCss(heroAccentStyle(hs.rotatorAccent), {responsive:true});
  const shared = hs.pinkActions ?? hs.classicActions ?? {};
  const pinkText = !classic ? {fontFamily:"var(--font-body)",fontWeight:500,fontSize:14,color:"#923655",...toCss(shared,{responsive:true})} : {};
  // Bố cục không-classic: nút chính mặc định là nút tô màu thương hiệu (chữ trắng) để khách nhận ra là nút bấm;
  // admin vẫn chọn "Nền trong suốt" hoặc màu nền riêng trong mục Nút chính.
  const primaryFilled = !classic && hs.btnPrimary?.transparentFill !== true && !hs.btnPrimary?.backgroundColor;
  const mcCfg = hs.mobileChips || {};
  const mobileChipItems = [
    typeof c.heroChip1 === "string" && c.heroChip1.trim() ? { key: "chip1", id: "chip1", icon: "✦", text: c.heroChip1.trim(), style: hs.chip1 } : null,
    typeof c.heroChip2 === "string" && c.heroChip2.trim() ? { key: "chip2", id: "chip2", icon: "♡", text: c.heroChip2.trim(), style: hs.chip2 } : null,
    typeof c.heroChip3 === "string" && c.heroChip3.trim() ? { key: "chip3", id: "chip3", icon: "✧", text: c.heroChip3.trim(), style: hs.chip3 } : null,
    ...(mcCfg.showCustom === true
      ? cards.map((card, index) => ({
          key: "image",
          id: card.id || `custom-${index}`,
          icon: "✦",
          text: card.text.trim(),
          style: null,
        }))
      : []),
  ].filter(Boolean);
  const showMobileChips = mcCfg.enabled !== false && mobileChipItems.length > 0;
  const mcAlpha = Math.min(100, Math.max(0, Number(mcCfg.bgOpacity ?? 86))) / 100;
  const mcHex = typeof mcCfg.backgroundColor === "string" && /^#[0-9a-fA-F]{6}$/.test(mcCfg.backgroundColor) ? mcCfg.backgroundColor : "#fffcfe";
  const mcR = parseInt(mcHex.slice(1, 3), 16);
  const mcG = parseInt(mcHex.slice(3, 5), 16);
  const mcB = parseInt(mcHex.slice(5, 7), 16);
  const mobileChipsWrapStyle = {
    "--hmc-mt": `${Math.max(0, Math.min(80, Number(mcCfg.marginTop ?? 16) || 0))}px`,
    "--hmc-gap": `${Math.max(4, Math.min(28, Number(mcCfg.gap ?? 8) || 0))}px`,
    "--hmc-py": `${Math.max(3, Math.min(20, Number(mcCfg.padY ?? 7) || 0))}px`,
    "--hmc-px": `${Math.max(8, Math.min(32, Number(mcCfg.padX ?? 14) || 0))}px`,
    "--hmc-radius": `${Math.max(0, Math.min(60, Number(mcCfg.borderRadius ?? 40) || 0))}px`,
    "--hmc-justify": mcCfg.align === "left" ? "flex-start" : mcCfg.align === "right" ? "flex-end" : "center",
    "--hmc-bg": `rgba(${mcR}, ${mcG}, ${mcB}, ${mcAlpha})`,
    ...(mcCfg.borderColor ? { "--hmc-border": mcCfg.borderColor } : {}),
    ...(mcCfg.iconColor ? { "--hmc-icon": mcCfg.iconColor } : {}),
  };
  const mobileChipsTextCss = toCss(mcCfg.text, { responsive: true });

  useEffect(() => {
    if (!playing || preview || reducedMotion || fontState === "pending" || words.length < 2) return;

    const t = setInterval(
      () => setI((v) => (v + 1) % words.length),
      2400
    );

    return () => clearInterval(t);
  }, [words.length, playing,preview,fontState,reducedMotion]);

  useEffect(() => {
    const el = section.current;
    if (!el || preview || reducedMotion || !playing) return;
    const hover = window.matchMedia("(hover: hover)");
    let frame = 0, clientX = 0, clientY = 0;
    const paint = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const fraction = (value, start, size) => Math.max(-.5, Math.min(.5, (value - start) / size - .5)).toFixed(3);
      el.style.setProperty("--px", fraction(clientX, rect.left, rect.width));
      el.style.setProperty("--py", fraction(clientY, rect.top, rect.height));
    };
    const move = event => {
      if (!hover.matches) return;
      clientX = event.clientX;
      clientY = event.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      el.style.setProperty("--px", "0");
      el.style.setProperty("--py", "0");
    };
    el.addEventListener("mousemove", move);
    el.addEventListener("mouseleave", reset);
    return () => {
      el.removeEventListener("mousemove", move);
      el.removeEventListener("mouseleave", reset);
      reset();
    };
  }, [playing, preview, reducedMotion]);

  const { select, selectedClass } = builderSelection(preview, selectedElement, onSelect);

  const previewWord = words[0] || "";

  // Chỉ gắn ảnh nền khi đã có URL thật từ admin/Firestore.
  // Khi đang loading (chưa có snapshot) → giữ nền gradient CSS, không load /hero.jpg cũ.
  const ready = preview || c.loading === false || c.shellReady === true;
  const sources=heroImageSources(c);
  const imageUrl=ready?sources.desktop:null;
  const imageMobileUrl=ready?sources.mobile:null;

  const imageKey=`${imageUrl || ''}|${imageMobileUrl || ''}`;
  const revealImage=event=>{
    const img=event.currentTarget;
    const decoded=img.decode ? img.decode() : Promise.resolve();
    decoded.then(()=>setPaintedImage(imageKey)).catch(()=>{if(img.naturalWidth)setPaintedImage(imageKey);});
  };

  return (
    <section
      ref={section}
      data-plain-labels={!classic && mcCfg.framed !== true || undefined}
      data-offscreen={!preview && !playing || undefined}
      data-paused={reducedMotion || undefined}
      data-font-state={fontState}
      style={!classic ? {"--desktop-copy-position": `${hs.desktopCopyPosition ?? 62}%`, "--mobile-copy-position": `${hs.mobileCopyPosition ?? 60}%`, "--hero-desktop-action-gap": `${shared.desktopBottomGap ?? 16}px`, "--hero-mobile-action-gap": `${shared.mobileBottomGap ?? 12}px`} : undefined}
      className={`hero ${preview ? "hero--preview" : ""}`}
      onClick={preview ? select("image") : undefined}
      data-builder-key={preview ? "image" : undefined}
    >
      {imageUrl && <picture style={!classic ? {"--pink-tint":(hs.tintPercent ?? 15)/100, "--hero-mobile-inset": Math.min(10,Math.max(0,hs.mobileImageInset ?? 5))+"%"} : undefined} key={imageKey} className={`hero-media${preview || paintedImage === imageKey ? " is-ready" : ""}`} aria-hidden="true">
        {imageMobileUrl && <source media="(max-width: 600px), (max-width: 1024px) and (orientation: portrait)" srcSet={sources.mobileSrcSet || imageMobileUrl} sizes="100vw"/>}
        <img data-mobile-art={!classic && !!imageMobileUrl && hs.mobileImageInset !== 0 || undefined} src={imageUrl} srcSet={sources.desktopSrcSet || undefined} sizes="100vw" alt="" loading="eager" fetchPriority="high" decoding="async" onLoad={revealImage}/>
      </picture>}


      {ready && <>
      {/* =========================
          THẺ KÍNH NỔI
      ========================= */}
      {(typeof c.heroChip1 === "string" && c.heroChip1.trim()) && <div
        className={`hero-chip chip-1 ${selectedClass("chip1")}`}
        style={{ "--d": 40 }}
        data-builder-key={preview ? "chip1" : undefined}
        onClick={select("chip1")}
      >
        <span className="chip-in" style={toCss(hs.chip1,{responsive:true})}>
          <b aria-hidden="true">✦</b> {c.heroChip1}
        </span>
      </div>}

      {(typeof c.heroChip2 === "string" && c.heroChip2.trim()) && <div
        className={`hero-chip chip-2 ${selectedClass("chip2")}`}
        style={{ "--d": -55 }}
        data-builder-key={preview ? "chip2" : undefined}
        onClick={select("chip2")}
      >
        <span className="chip-in" style={toCss(hs.chip2,{responsive:true})}>
          <b aria-hidden="true">♡</b> {c.heroChip2}
        </span>
      </div>}

      {(typeof c.heroChip3 === "string" && c.heroChip3.trim()) && <div
        className={`hero-chip chip-3 ${selectedClass("chip3")}`}
        style={{ "--d": 30 }}
        data-builder-key={preview ? "chip3" : undefined}
        onClick={select("chip3")}
      >
        <span className="chip-in" style={toCss(hs.chip3,{responsive:true})}>
          <b aria-hidden="true">✧</b> {c.heroChip3}
        </span>
      </div>}

      {cards.map((card, index) => <div key={card.id || index} className="hero-chip hero-chip-custom" style={{ "--d": 20, left: `clamp(140px, ${Number.isFinite(card.x) ? Math.max(0, Math.min(100, card.x)) : 50}%, calc(100% - 140px))`, top: `clamp(40px, ${Number.isFinite(card.y) ? Math.max(0, Math.min(100, card.y)) : 50}%, calc(100% - 40px))` }} onClick={select("image")}><span className="chip-in">{card.text}</span></div>)}

      {/* =========================
          VÒNG CHỮ XOAY
      ========================= */}
      {(preview || c.heroRingText) && <Action
        {...actionProps("/san-pham")}
        className={`hero-ring ${selectedClass("ring")}`}
        aria-label={label("Xem sản phẩm")}
        data-builder-key={preview ? "ring" : undefined}
        onClick={select("ring")}
      >
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <path
              id={preview ? "ringPathPreview" : "ringPath"}
              d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0"
            />
          </defs>

          <text style={{...toCss(hs.ring),fill:hs.ring?.color}}>
            <textPath href={preview ? "#ringPathPreview" : "#ringPath"}>
              {c.heroRingText}
            </textPath>
          </text>
        </svg>

        <b aria-hidden="true">✿</b>
      </Action>}

      {/* =========================
          NỘI DUNG HERO
      ========================= */}
      <div className="hero-content" style={{visibility:fontState === "pending" ? "hidden" : undefined}} onClick={(e) => e.stopPropagation()}>
        <div className="hero-copy">
        {typeof c.heroEyebrow === "string" && c.heroEyebrow.trim() && <p
          className={`small-text ${selectedClass("eyebrow")}`}
          style={toCss(hs.eyebrow,{responsive:true})}
          data-builder-key={preview ? "eyebrow" : undefined}
          onClick={select("eyebrow")}
        >
          {c.heroEyebrow}
        </p>}

        <h1
          className={`hero-title ${selectedClass("title")}`}
          aria-label={c.heroTitle || undefined}
          key={c.heroTitle}
          style={toCss(hs.title,{responsive:true})}
          data-builder-key={preview ? "title" : undefined}
          onClick={select("title")}
        >
          <span className="hero-title-line" aria-hidden="true">
            {Array.from(c.heroTitle || "").map((ch, n) => (
              <span
                key={n}
                className={ch === " " ? "hero-letter hero-letter-space" : "hero-letter"}
              >
                {ch === " " ? "\u00A0" : ch}
              </span>
            ))}
          </span>
          {!String(c.heroTitle || "").trim() && <span className="sr-only">{String(c.heroSeoHeading || "").trim() || label("ORORA – Chăm sóc cơ thể chuẩn Y khoa Nhật Bản")}</span>}
        </h1>

        <p
          className={`description ${selectedClass("description")}`}
          style={toCss(hs.description,{responsive:true})}
          data-builder-key={preview ? "description" : undefined}
          onClick={select("description")}
        >
          {c.heroDescription}
        </p>

        {(preview || words.length > 0) && <p
          className={`hero-rotator ${selectedClass("rotator")}`}
          data-builder-key={preview ? "rotator" : undefined}
          onClick={select("rotator")}
          style={toCss(hs.rotator,{responsive:true})}
        >
          <span className="rotator-prefix">{c.heroRotatorPrefix ?? "Làn da"}</span>{" "}
          <span className="rotator-box">
            {words.map((word,index)=><span className="rotator-measure" aria-hidden="true" key={index} style={accent}>{word}</span>)}
            <em key={preview ? previewWord : i} className={i===0 ? "is-initial" : undefined} style={accent}>
              {preview ? previewWord : words[i % words.length]}
            </em>
          </span>{" "}
          <span className="rotator-suffix">{label(c.heroRotatorSuffix ?? "mỗi ngày")}</span>
        </p>}

        {showMobileChips && (
          <div className="hero-mobile-chips" style={mobileChipsWrapStyle}>
            {mobileChipItems.map((item) => (
              <span
                key={item.id}
                className={`hero-mobile-chip ${selectedClass(item.key)}`}
                style={{ ...mobileChipsTextCss, ...toCss(item.style, { responsive: true }) }}
                onClick={preview ? select(item.key) : undefined}
              >
                <b aria-hidden="true">{item.icon}</b> {item.text}
              </span>
            ))}
          </div>
        )}

        </div>

        {/* =========================
            BUTTONS
        ========================= */}
        <div className="hero-actions" style={!classic ? {paddingTop:`${shared.offset ?? 12}px`} : undefined}>
          <Action
            {...actionProps(classic ? c.heroButtonLink || "#about" : c.shopButtonLink || "#shop")}
            className={`hero-btn hero-btn-primary ${primaryFilled ? "is-filled" : ""} ${selectedClass("btnPrimary")}`}
            style={{
              ...(!classic ? {...pinkText, ...(primaryFilled ? {color: hs.btnPrimary?.color || "#ffffff"} : {})} : toCss(hs.btnPrimary,{responsive:true})),
              background: hs.btnPrimary?.transparentFill ? "transparent" : hs.btnPrimary?.backgroundColor,
              ...(hs.btnPrimary?.borderColor ? { borderColor: hs.btnPrimary.borderColor } : {}),
              ...(hs.btnPrimary?.borderRadius != null ? { borderRadius: `${hs.btnPrimary.borderRadius}px` } : {}),
            }}
          data-builder-key={preview ? "btnPrimary" : undefined}
            onClick={select("btnPrimary")}
          >
            {label(classic ? c.heroButtonText || "Khám phá" : !c.shopButtonText || /^(sản phẩm|products)$/i.test(c.shopButtonText.trim()) ? "Xem sản phẩm" : c.shopButtonText)}
            {classic && <ButtonIcon name="heroPrimary"/>}
          </Action>

          <Action
            {...actionProps(classic ? c.shopButtonLink || "#shop" : c.heroButtonLink || "#about")}
            className={`hero-btn hero-btn-ghost ${selectedClass("btnSecondary")}`}
            style={{...(!classic ? {...pinkText, color:heroSecondaryColor(hs)} : toCss(hs.btnSecondary,{responsive:true})),background:hs.btnSecondary?.transparentFill ? "transparent" : hs.btnSecondary?.backgroundColor,borderColor:hs.btnSecondary?.borderColor,borderRadius:hs.btnSecondary?.borderRadius==null?undefined:`${hs.btnSecondary.borderRadius}px`}}
          data-builder-key={preview ? "btnSecondary" : undefined}
            onClick={select("btnSecondary")}
          >
            {label(classic ? c.shopButtonText || "Xem sản phẩm" : c.heroButtonText || "Khám phá")}
          </Action>
        </div>
      </div>

      {/* =========================
          CUỘN
      ========================= */}
      {(preview || c.heroScrollText) && <div
        className={`scroll ${selectedClass("scroll")}`}
        style={toCss(hs.scroll,{responsive:true})}
          data-builder-key={preview ? "scroll" : undefined}
        onClick={select("scroll")}
      >
        <span>{label(c.heroScrollText)}</span>
        <div />
      </div>}
      </>}
    </section>
  );
}

export default Hero;
