import {localizedPath} from "./locale-path";
import {analyticsPath} from './analytics';
let memoryVisitor;
export function send(type,path=window.location.pathname,eventId){
  try{
    if(navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true)return;
    const safe=analyticsPath(localizedPath(path, "vi"));if(!safe)return;
    let visitor=memoryVisitor;
    if(!visitor){try{visitor=localStorage.getItem('orora.analytics.visitor');if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(visitor||'')){visitor=crypto.randomUUID();localStorage.setItem('orora.analytics.visitor',visitor);}}catch{visitor=crypto.randomUUID();}memoryVisitor=visitor;}
    const body=JSON.stringify({visitorId:visitor,eventId:eventId||crypto.randomUUID(),device:window.matchMedia("(max-width: 767px)").matches?"mobile":"desktop",type,path:safe});
    fetch('/api/analytics',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{});
  }catch{/* Metrics must never interrupt shopping. */}
}
