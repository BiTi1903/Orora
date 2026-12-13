import {useStorefrontTranslate} from "../lib/i18n";
import { animateChatExit } from "../hooks/useChatEntrance";
import {animateButtonPress, cancelButtonPress} from "../lib/button-press";
import ChatHint from "./ChatHint";
import { lazy, Suspense, useCallback, useEffect, useId, useRef, useState } from "react";
import { clampFloatingPosition, mobileChatObstacles } from "../lib/floating-position";
import "../styles/chat-button.css";
import useHomeContent from "../hooks/useHomeContent";
import { contactLinks } from "../lib/contact";
import { chatSettings } from "../lib/chat";
import { useLocation } from "react-router-dom";
// Khung chat chỉ tải khi khách mở chat (bấm giữ nút chat là bắt đầu tải trước để mở không bị trễ).
// Đã tải xong (thường do bấm giữ nút trước khi nhả tay) thì dùng thẳng, khỏi qua Suspense để khung mở ngay.
let LoadedChatWindow = null;
const loadChatWindow = () => import("./ChatWindow").then((module) => { LoadedChatWindow = module.default; return module; });
const LazyChatWindow = lazy(loadChatWindow);

function ChatButton() {
  const tr = useStorefrontTranslate();
  const home = useHomeContent();
  const { zalo } = contactLinks(home, "", home.productDetailStyles?.contactActions || {});
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const exitAnimation = useRef(null);
  const motion = home.navStyles?.surfaces;
  const [hintEpoch,setHintEpoch]=useState(()=>window.__ororaEnteredAt || Date.now());
  const [channel,setChannel] = useState("choose");
  const panelId = useId();
  const [chatMetadata, setChatMetadata] = useState(null);
  // Khung chat dựng từ lần mở đầu và giữ nguyên (hội thoại không mất khi đóng/mở lại).
  // Chọn kiểu component một lần: đổi giữa chừng sẽ dựng lại khung và mất hội thoại.
  const [ChatWindow, setChatWindow] = useState(null);
  if (open && !ChatWindow) setChatWindow(() => LoadedChatWindow || LazyChatWindow);
  const settings = chatSettings({ ...chatMetadata?.settings, ...home.chatSettings });
  const button = useRef(null);
  const drag = useRef(null);
  const dockSide=useRef('left');
  const [popupSide,setPopupSide]=useState('left');
  const suppressClick = useRef(false);
  const [position, setPosition] = useState(null);
  const [dragging, setDragging] = useState(false);
  const clamp = useCallback((next) => {
    const rect = {width:button.current.offsetWidth,height:button.current.offsetHeight};
    const view = window.visualViewport;
    return clampFloatingPosition(next, { width: view?.width || window.innerWidth, height: view?.height||window.innerHeight, offsetLeft: view?.offsetLeft || 0, offsetTop: view?.offsetTop || 0 }, rect);
  }, []);
  const chatDockGap=home.navStyles?.surfaces?.chatDockGap;
  const dock=useCallback(()=>{
    const node=button.current;if(!node)return null;
    const reserved=document.documentElement.classList.contains('has-mobile-shop-nav')?(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mobile-shop-nav-height'))||64):0;
    const size=window.innerWidth<=600?46:52,bottom=reserved?reserved+16:window.innerWidth<=600?20:24;
    const top=window.innerHeight-bottom-size,gap=Math.max(8,Math.min(32,Number(chatDockGap??14)));
    const buyBar = document.querySelector('.product-mobile-buy:not(.is-preview)');
    const buyFixed = buyBar && getComputedStyle(buyBar).position === 'fixed';
    const buyRect = buyFixed ? buyBar.getBoundingClientRect() : null;
    const buyTop = buyRect?.height
      ? Math.min(buyRect.top, window.innerHeight - reserved - buyRect.height)
      : Infinity;
    const aboveBuy = buyTop - node.offsetHeight - gap;
    const dockTop = top + (size - node.offsetHeight) / 2;
    return clamp({x:dockSide.current==='left'?-10000:10000,y:Math.min(dockTop, aboveBuy)});
  }, [clamp,chatDockGap]);
  useEffect(() => {
    // Đọc vị trí sau khi trang vẽ xong (rAF rồi setTimeout) để không buộc trình duyệt tính lại bố cục giữa khung hình.
    let frame,timer;const update=()=>{cancelAnimationFrame(frame);clearTimeout(timer);frame=requestAnimationFrame(()=>timer=setTimeout(()=>{if(!button.current||drag.current?.moved)return;const next=dock();setPosition(current=>current&&Math.abs(current.x-next.x)<.5&&Math.abs(current.y-next.y)<.5?current:next);}));};
    update();window.addEventListener('resize',update);window.visualViewport?.addEventListener('resize',update);
    const observer=new MutationObserver(update);observer.observe(document.documentElement,{attributes:true,attributeFilter:['class','style']});
    return()=>{cancelAnimationFrame(frame);clearTimeout(timer);observer.disconnect();window.removeEventListener('resize',update);window.visualViewport?.removeEventListener('resize',update);};
  },[home.loading,settings.enabled,location.pathname,dock]);
  // Watch only the small strip occupied by the docked launcher, including late-loading product copy.
  useEffect(() => {
    const launcher = button.current?.parentElement;
    if (!launcher || !position || open || dragging || !window.IntersectionObserver) return;
    const {x, y} = position;
    const margin = [y, innerWidth - x - launcher.offsetWidth, innerHeight - y - launcher.offsetHeight, x]
      .map(value => -Math.floor(value - 6) + "px").join(" ");
    const covered = new Set();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) covered.add(entry.target);
        else covered.delete(entry.target);
      }
      launcher.toggleAttribute("data-obstructed", covered.size > 0);
    }, { rootMargin: margin });
    const main = document.querySelector("main");
    const selector = innerWidth <= 768 ? mobileChatObstacles : "footer.footer";
    // Observe layout changes instead of scanning content on every scroll.
    let targets = new Set();
    const attach = () => {
      const next = new Set(main?.querySelectorAll(selector));
      for (const target of targets) {
        if (next.has(target)) continue;
        observer.unobserve(target);
        covered.delete(target);
      }
      for (const target of next) if (!targets.has(target)) observer.observe(target);
      targets = next;
      launcher.toggleAttribute("data-obstructed", covered.size > 0);
    };
    const resize = new ResizeObserver(attach);
    if (main) resize.observe(main);
    return () => {
      resize.disconnect();
      observer.disconnect();
      launcher.removeAttribute("data-obstructed");
    };
  }, [position, open, dragging, location.pathname, home.loading, settings.enabled]);
  const finishDrag = (event) => {
    if (!drag.current || event.pointerId !== drag.current.pointerId) return;
    suppressClick.current = drag.current.moved;
    if(drag.current.moved){const dx=event.clientX-drag.current.startX;dockSide.current=event.type==='pointerup'&&Math.abs(dx)>60?(dx>0?'right':'left'):dockSide.current;setPopupSide(dockSide.current);setPosition(dock());}
    button.current?.style.removeProperty('--chat-stretch');
    drag.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  useEffect(() => () => {
    exitAnimation.current?.cancel();
    exitAnimation.current = null;
  }, [settings.enabled]);
  useEffect(() => {
    const onExternalOpen = (event) => {
      setChannel(event.detail?.channel === "ai" ? "ai" : "choose");
      setOpen(true);
    };
    window.addEventListener("orora-chat-open", onExternalOpen);
    return () => window.removeEventListener("orora-chat-open", onExternalOpen);
  }, []);
  const close = useCallback(() => {
    if (exitAnimation.current) return;
    const finish = () => {
      setHintEpoch(Date.now());
      setOpen(false);
      requestAnimationFrame(() => button.current?.focus({ preventScroll: true }));
    };
    const panel = document.getElementById(panelId);
    const animation = animateChatExit(panel, button.current, motion);
    if (!animation) { finish(); return; }
    exitAnimation.current = animation;
    panel.inert = true;
    animation.finished.then(() => {
      if (exitAnimation.current !== animation) return;
      exitAnimation.current = null;
      finish();
    }).catch(() => { panel.inert = false; });
  }, [panelId, motion]);
  if (home.loading || !settings.enabled) return null;
  return (
    <><div className={`orora-chat-launcher${dragging?' is-dragging':''}`} style={position ? { left: position.x, top: position.y, right: "auto", bottom: "auto" } : {visibility:"hidden"}}><button type="button"
      ref={button}
      className={`chat-button${position ? " is-positioned" : ""}${dragging ? " is-dragging" : ""}`}
      onDragStart={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) return;
        loadChatWindow().catch(() => {});
        cancelButtonPress(event.currentTarget, "orora-chat-press");
        const rect = event.currentTarget.getBoundingClientRect();
        suppressClick.current = false;
        drag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, x: rect.left, y: rect.top, moved: false };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const current = drag.current;
        if (!current || event.pointerId !== current.pointerId) return;
        const dx = event.clientX - current.startX;
        const dy = event.clientY - current.startY;
        if (!current.moved && Math.hypot(dx, dy) < 8) return;
        current.moved = true;
        setDragging(true);
        button.current.style.setProperty('--chat-stretch',String((window.innerWidth>768||home.navStyles?.surfaces?.chatStretch===false)?1:1+Math.min(Math.abs(dx)/180,.45)));
        setPosition(clamp({ x: current.x + dx*.6, y: current.y + dy }));
      }}
      onFocus={() => { loadChatWindow().catch(() => {}); }}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onLostPointerCapture={finishDrag}
      onClick={(event) => {
        if (event.detail !== 0 && suppressClick.current) {
          event.preventDefault(); event.stopPropagation(); suppressClick.current = false; return;
        }
        animateButtonPress(event.currentTarget,true);
        if (open) { close(); return; }
        setChannel(zalo ? "choose" : "ai");
        setOpen(true);
      }}
      aria-label={tr(open ? "Đóng chat với ORORA" : "Chat với ORORA")}
      aria-expanded={open}
      aria-controls={open ? panelId : undefined}
      title={tr("Trò chuyện với ORORA, kéo để di chuyển")}
    >
      <span className="chat-icon" aria-hidden="true">{open ? "×" : "✦"}</span>
      <span className="chat-text">Trò chuyện cùng ORORA</span>
    </button>{!open && <ChatHint open={false} dismissed={false} settings={settings} anchor={button} position={position} startedAt={hintEpoch} onOpen={() => { setChannel(zalo ? "choose" : "ai"); setOpen(true); }} />}</div>{ChatWindow && <Suspense fallback={null}><ChatWindow open={open} channel={channel} path={location.pathname} zalo={zalo} onMetadata={setChatMetadata} onAI={() => setChannel("ai")} onClose={close} anchor={button} motion={home.navStyles?.surfaces} anchorY={position?.y} panelWidth={home.navStyles?.surfaces?.chatPanelWidth} panelHeight={home.navStyles?.surfaces?.chatPanelHeight} dockSide={popupSide} id={panelId} settings={settings} /></Suspense>}</>
  );
}

export default ChatButton;
