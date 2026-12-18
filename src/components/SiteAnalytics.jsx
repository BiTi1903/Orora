import {localizedPath} from "../lib/locale-path";
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {send} from '../lib/shop-analytics';
import {rememberTrafficSource} from '../lib/traffic-source';
let previousPage;
export default function SiteAnalytics(){
  const location=useLocation();
  const currentPath=useRef(location.pathname);
  useEffect(()=>{
    rememberTrafficSource();
    // Nhờ lượt truy cập chạy các việc đến hạn (nhắc thanh toán, tự hủy đơn quá hạn, nhắc giỏ…): máy chủ tự khóa
    // tối đa 1 lượt/phút; mỗi tab chỉ gọi tối đa 2 phút/lần. Lịch GitHub và dịch vụ hẹn giờ ngoài vẫn là dự phòng.
    if(!import.meta.env.PROD)return;
    try{
      const last=Number(sessionStorage.getItem('orora.tick')||0);
      if(Date.now()-last<120000)return;
      sessionStorage.setItem('orora.tick',String(Date.now()));
    }catch{/* Storage is optional. */}
    fetch('/api/orders?tick=1',{keepalive:true,cache:'no-store'}).catch(()=>{});
  },[]);
  useEffect(()=>{
    currentPath.current=location.pathname;
    if(location.pathname.startsWith('/admin')){previousPage=undefined;return;}
    const pageKey=`${location.key}:${location.pathname}`;
    const timer=setTimeout(()=>{if(previousPage!==pageKey){previousPage=pageKey;send('page_view',location.pathname);}},150);
    return()=>clearTimeout(timer);
  },[location.pathname,location.key]);
  useEffect(()=>{
    // Bubble after React's carousel capture handler: cancelled drags never reach here.
    const click=event=>{if(currentPath.current.startsWith('/admin')||event.button!==0)return;const link=event.target?.closest?.('a[href]');if(!link)return;try{const url=new URL(link.href,window.location.origin);if(url.origin===window.location.origin&&localizedPath(url.pathname,'vi').startsWith('/product/'))send('product_click',url.pathname);}catch{/* Ignore invalid links. */}};
    document.addEventListener('click',click);return()=>document.removeEventListener('click',click);
  },[]);
  return null;
}
