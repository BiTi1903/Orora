import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
export function startHomeAnimations(root){
 const classic=root.ownerDocument.documentElement.dataset.ororaLayout==='classic';
 const motion=gsap.matchMedia();
 motion.add('(prefers-reduced-motion: no-preference) and (min-width: 769px) and (pointer: fine)',()=>{
  const context=gsap.context(()=>{
   const below=selector=>Array.from(root.querySelectorAll(selector)).filter(node=>node.getBoundingClientRect().top>=window.innerHeight);
   // Never hide content that is already visible when this deferred module loads.
   const hero=root.querySelector('.hero'),image=hero?.querySelector('.hero-media img');
   const pan=parseFloat(getComputedStyle(root).getPropertyValue('--home-scroll-pan'))||0;
   if(image&&pan>0){
    gsap.fromTo(image,{scale:1+pan/50,yPercent:0},{yPercent:pan,ease:'none',scrollTrigger:{trigger:hero,start:'top top',end:'bottom top',scrub:true}});
   }
   below('.collection').forEach(section=>{
    const label=section.querySelector('.collection-label'),titles=section.querySelectorAll('.collection-title-line');
    const timeline=gsap.timeline({scrollTrigger:{trigger:section,start:'top 82%',end:'top 45%',scrub:1}});
    if(label)timeline.from(label,{x:classic?-24:-8,opacity:classic?0:.4});
    if(titles.length)timeline.from(titles,{y:classic?40:16,opacity:classic?0:.4,stagger:classic?.12:.1},label?'-=0.15':0);
   });
   const cards=below('.gallery-item');
   if(cards.length){
    const distance=classic?42:Number(getComputedStyle(root).getPropertyValue('--shop-entry-distance').trim()||18);
    ScrollTrigger.batch(cards,{start:'top 92%',once:true,onEnter:batch=>{
     gsap.from(batch,{y:distance,opacity:classic?0:.5,duration:.42,clearProps:'transform,opacity',overwrite:'auto'});
    }});
   }
   below('.collection-bottom').forEach(node=>gsap.from(node,{y:24,opacity:0,scrollTrigger:{trigger:node,start:'top 92%',end:'top 68%',scrub:1}}));
   ScrollTrigger.refresh();
  },root);
  return()=>context.revert();
 });
 return()=>motion.revert();
}
