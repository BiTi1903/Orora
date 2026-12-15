import { useLayoutEffect,useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// Ignore hover lifts and reveal animations when measuring the catalog position.
function layoutTop(card) {
 let y = 0;
 for (let node=card; node; node=node.offsetParent) y+=node.offsetTop;
 return y;
}

export default function ScrollToTop(){
 const {pathname,hash,search,key,state}=useLocation(),lastPath=useRef(null);
 const navigationType = useNavigationType();
 const positions = useRef(new Map());
 useLayoutEffect(() => {
  if (pathname !== '/') return;
  const record = () => {
   if (positions.current.size > 40) positions.current.delete(positions.current.keys().next().value);
   positions.current.set(key, {top:window.scrollY});
  };
  const rememberCard = event => {
   const link = event.target.closest?.('.gallery-item a[href*="/product/"]');
   if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
   positions.current.set(key, {top:window.scrollY, href:link.getAttribute('href'),
    offset:layoutTop(link.closest('.gallery-item')) - window.scrollY});
  };
  window.addEventListener('scroll', record, { passive: true });
  document.addEventListener('click', rememberCard, true);
  return () => {
   document.removeEventListener('click', rememberCard, true);
   window.removeEventListener('scroll', record);
  };
 }, [key, pathname]);
 useLayoutEffect(()=>{
  const previous=window.history.scrollRestoration;
  window.history.scrollRestoration='manual';
  return()=>{window.history.scrollRestoration=previous;};
 },[]);
 useLayoutEffect(()=>{
  const firstLoad=lastPath.current===null;
  const pathChanged=lastPath.current!==pathname;lastPath.current=pathname;
  if (!pathChanged && navigationType !== 'POP' && state?.keepScroll) return;
  const saved = pathname === '/' && navigationType === 'POP' ? positions.current.get(key) : undefined;
  if (saved !== undefined) {
   const restore = () => {
    const card = saved.href && [...document.querySelectorAll('.gallery-item a[href]')]
     .find(link=>link.getAttribute('href')===saved.href)?.closest('.gallery-item');
    const top = card ? layoutTop(card) - saved.offset : saved.top;
    if (Math.abs(window.scrollY - top) >= 1) window.scrollTo({top, behavior:'instant'});
   };
   const observer = new ResizeObserver(restore);
   const stop = () => {
    observer.disconnect();
    clearTimeout(timer);
    window.removeEventListener('wheel', stop);
    window.removeEventListener('touchstart', stop);
    window.removeEventListener('keydown',stop);
    window.removeEventListener('pointerdown',stop);
   };
   const timer = setTimeout(stop, 2500);
   window.addEventListener('wheel', stop, { passive: true });
   window.addEventListener('touchstart', stop, { passive: true });
   window.addEventListener('keydown',stop);
   window.addEventListener('pointerdown',stop);
   observer.observe(document.body);
   const shop = document.getElementById('shop');
   if (shop) observer.observe(shop);
   restore();

   return stop;
  }
  let id=(hash||'').slice(1);
  try{id=decodeURIComponent(id);}catch{/* An invalid fragment must not crash the page. */}
  if(!id){
   // Lần tải đầu trang đã ở đầu (cuộn tự khôi phục đã tắt): không gọi scrollTo để khỏi buộc tính bố cục khi trang đang dựng.
   if(firstLoad)return;
   if(!pathChanged&&pathname!=='/tra-cuu-don-hang'&&pathname!=='/')return;
   const top=()=>window.scrollTo({top:0,left:0,behavior:'instant'});
   top();
   // Safari may finish unlocking the drawer / restoring layout after this effect.
   const frame=requestAnimationFrame(()=>{if(window.scrollY!==0)top();});
   return()=>cancelAnimationFrame(frame);
  }
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const behavior=pathChanged||reduced?'instant':'smooth';
  const go=()=>{const target=document.getElementById(id);if(!target)return false;target.scrollIntoView({behavior,block:'start'});return true;};
  if(go())return;
  // Firebase can resolve after several seconds; observe the target appearing
  // rather than retry only during the first 700ms. Stop if the user takes over.
  const observer=new MutationObserver(()=>{if(go())stop();});
  const interrupt=event=>{if(event.type!=='keydown'||['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key))stop();};
  const stop=()=>{observer.disconnect();clearTimeout(timer);window.removeEventListener('wheel',interrupt);window.removeEventListener('touchstart',interrupt);window.removeEventListener('keydown',interrupt);};
  const timer=setTimeout(stop,10000);
  observer.observe(document.body,{childList:true,subtree:true});
  window.addEventListener('wheel',interrupt,{passive:true});window.addEventListener('touchstart',interrupt,{passive:true});window.addEventListener('keydown',interrupt);
  return stop;
 },[pathname,hash,search,key,state,navigationType]);
 return null;
}
