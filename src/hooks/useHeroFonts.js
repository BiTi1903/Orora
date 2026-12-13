import {useEffect,useState} from 'react';
export default function useHeroFonts(){
 const [state,setState]=useState(()=>typeof document==='undefined'||!document.fonts?'ready':'pending');
 useEffect(()=>{
  if(!document.fonts)return;
  let alive=true;
  // A failed font request must not leave the hero hidden indefinitely.
  const timer=setTimeout(()=>{if(alive)setState(current=>current==='pending'?'fallback':current);},1000);
  const frame=requestAnimationFrame(()=>{
   if(alive)document.fonts.ready.then(()=>{if(alive){clearTimeout(timer);setState('ready');}});
  });
  return()=>{alive=false;cancelAnimationFrame(frame);clearTimeout(timer);};
 },[]);
 return state;
}
