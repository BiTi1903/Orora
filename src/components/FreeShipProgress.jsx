import {useEffect,useRef} from 'react';
import {freeShippingMessage,freeShippingThreshold,validShippingFee} from '../lib/shipping';
import {formatVnd} from '../lib/commerce';
import {burstAt} from '../lib/burst';
import {FREE_SHIP_COPY} from '../lib/cart-copy';
import {freeShipTextCss} from '../lib/free-ship-style';
// Thanh "còn X đ nữa được miễn phí giao hàng"; đạt mức thì bung cánh hoa một lần.
export default function FreeShipProgress({shipping,total,settings}){
 const barRef=useRef(null),reachedRef=useRef(null);
 const threshold=freeShippingThreshold(shipping);
 const valid=validShippingFee(threshold)&&threshold>0&&Number.isSafeInteger(total);
 const reached=valid&&total>threshold;
 useEffect(()=>{
  if(!valid)return;
  if(reachedRef.current===false&&reached&&settings.freeShipCelebrate!==false)burstAt(barRef.current?.getBoundingClientRect(),{count:14,spread:80});
  reachedRef.current=reached;
 },[valid,reached,settings.freeShipCelebrate]);
 if(!valid)return null;
 const textStyle=freeShipTextCss(settings.freeShipText);
 if(settings.freeShipBar===false)return <p style={textStyle}>{freeShippingMessage(shipping,total)}</p>;
 const copy={...FREE_SHIP_COPY,...settings.copy};
 const percent=Math.max(4,Math.min(100,Math.round(total/(threshold+1)*100)));
 const text=reached?copy.freeShipReached:copy.freeShipRemaining.replace(/\{\{amount\}\}/g,formatVnd(threshold+1-total));
 return <div className={`cart-free-ship${reached?' is-reached':''}`} ref={barRef} style={{'--free-ship-bar':settings.freeShipBarColor||undefined,'--free-ship-track':settings.freeShipTrackColor||undefined}}>
  <p role="status" style={textStyle}>{text}</p>
  <div className="cart-free-ship-track" role="progressbar" aria-label={copy.freeShipLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={reached?100:percent}><span style={{width:`${reached?100:percent}%`}}/></div>
 </div>;
}
