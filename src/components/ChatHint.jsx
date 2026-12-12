import { mobileChatObstacles } from "../lib/floating-position";
import { toCss } from "../lib/typography";
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
export default function ChatHint({ open, dismissed, settings, anchor, position, startedAt, onOpen }) {
 const [visible,setVisible]=useState(false);
 const used=useRef(false);
 const hint=useRef(null);
 useLayoutEffect(()=>{
  if(!visible||open||dismissed||settings.hintEnabled===false)return;
  const node=hint.current,button=anchor.current;
  if(!node||!button)return;
  const collisions=new Set();
  let observer,selector,frame=0;
  const show=()=>{
   node.style.visibility=collisions.size?'hidden':'visible';
   node.inert=collisions.size>0;
  };
  const observeTree=(element,adding)=>{
   if(element.nodeType!==1)return;
   const targets=[...element.querySelectorAll(selector)];
   if(element.matches(selector))targets.push(element);
   for(const target of targets){
    if(adding)observer.observe(target);
    else {observer.unobserve(target);collisions.delete(target);}
   }
  };
  const place=()=>{
   frame=0;
   const rect=button.getBoundingClientRect(),box=node.getBoundingClientRect();
   const view=window.visualViewport,left=view?.offsetLeft||0,width=view?.width||innerWidth;
   const x=Math.max(left+12,Math.min(rect.right-box.width,left+width-box.width-12));
   node.style.left=`${x-rect.left}px`;
   const below=rect.top-box.height-18<(view?.offsetTop||0)+12;
   node.style.top=below?'calc(100% + 18px)':'auto';
   node.style.bottom=below?'auto':'calc(100% + 18px)';
   const placed=node.getBoundingClientRect();
   observer?.disconnect();
   collisions.clear();
   const media = '.product-detail-gallery,.product-detail-thumbs-wrap,.gallery-image,.lookbook-media';
   selector=innerWidth<=768 ? media+','+mobileChatObstacles : media;
   observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
     if(entry.isIntersecting&&entry.intersectionRect.width&&entry.intersectionRect.height)collisions.add(entry.target);
     else collisions.delete(entry.target);
    }
    show();
   },{rootMargin:[-placed.top,placed.right-document.documentElement.clientWidth,placed.bottom-document.documentElement.clientHeight,-placed.left].map(n=>Math.round(n)+'px').join(' ')});
   observeTree(document.body,true);
   show();
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(place);};
  place();
  const changes=new MutationObserver(records=>{
   for(const record of records){
    record.removedNodes.forEach(n=>observeTree(n,false));
    record.addedNodes.forEach(n=>observeTree(n,true));
   }
   show();
  });
  changes.observe(document.body,{childList:true,subtree:true});
  const size=new ResizeObserver(schedule);size.observe(button);size.observe(node);
  window.addEventListener('resize',schedule);window.visualViewport?.addEventListener('resize',schedule);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();changes.disconnect();size.disconnect();window.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('resize',schedule);};
 },[visible,open,dismissed,settings.hintEnabled,anchor,position]);
 useEffect(()=>{
  if(open||settings.hintEnabled===false)return;
  const delay=visible?(settings.hintDuration??3):(used.current?(settings.hintRepeatDelay??10):settings.hintDelay);
  const wait=delay*1000-(!visible&&!used.current&&startedAt ? Math.max(0,Date.now()-startedAt) : 0);
  const timer=setTimeout(()=>{used.current=true;setVisible(current=>!current);},Math.max(0,wait));
  return ()=>clearTimeout(timer);
 },[open,visible,settings.hintEnabled,settings.hintDelay,settings.hintDuration,settings.hintRepeatDelay,startedAt]);
 if(!visible||open||dismissed||settings.hintEnabled===false)return null;
 return <div ref={hint} className="orora-chat-hint is-anchored" role="status"><button type="button" className="orora-chat-hint-message" style={{ fontFamily: settings.fontFamily || undefined, ...toCss(settings.textStyles?.hint), textDecoration: settings.textStyles?.hint?.textDecoration }} onClick={onOpen}>{settings.hintText}</button><button type="button" className="orora-chat-hint-close" aria-label="Đóng lời nhắc chat" onClick={()=>setVisible(false)}>×</button></div>;
}
