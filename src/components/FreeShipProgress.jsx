import {useEffect,useRef} from 'react';
import {shippingOfferTemplate,freeShippingProgress,formatShippingOffer} from '../lib/shipping';
import {formatVnd} from '../lib/commerce';
import {burstAt} from '../lib/burst';
import {FREE_SHIP_COPY} from '../lib/cart-copy';
import {freeShipTextCss} from '../lib/free-ship-style';
import {useStorefrontTranslate} from '../lib/i18n';
export default function FreeShipProgress({shipping,total,settings}){
 const tr=useStorefrontTranslate();
 const barRef=useRef(null),reachedRef=useRef(null);
 const progress=freeShippingProgress(shipping,total);
 const valid=Boolean(progress);
 const reached=progress?.reached;
 useEffect(()=>{
  if(!valid)return;
  if(barRef.current&&reachedRef.current===false&&reached&&settings.freeShipCelebrate!==false)burstAt(barRef.current.getBoundingClientRect(),{count:14,spread:80});
  reachedRef.current=reached;
 },[valid,reached,settings.freeShipCelebrate]);
 if(!valid)return null;
 const textStyle=freeShipTextCss(settings.freeShipText);
 const copy={...FREE_SHIP_COPY,...settings.copy};
 const percent=Math.max(4,Math.min(99,Math.round(total/(progress.threshold+1)*100)));
 const text=reached?tr(copy.freeShipReached):formatShippingOffer(tr(shippingOfferTemplate(copy.freeShipRemaining)),progress,formatVnd);
 if(settings.freeShipBar===false)return <p role="status" style={textStyle}>{text}</p>;
 return <div className={`cart-free-ship${reached?' is-reached':''}`} ref={barRef} style={{'--free-ship-bar':settings.freeShipBarColor||undefined,'--free-ship-track':settings.freeShipTrackColor||undefined}}>
  <p role="status" style={textStyle}>{text}</p>
  <div className="cart-free-ship-track" role="progressbar" aria-label={tr(copy.freeShipLabel)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={reached?100:percent}><span style={{width:`${reached?100:percent}%`}}/></div>
 </div>;
}
