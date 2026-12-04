import {startProgress} from './top-progress';
import {productMainImage} from './image-cdn';
const warmed=new Set();
let detail,detailModule;
// Mã trang chi tiết dùng chung cho React.lazy (App.jsx) và phần tải sẵn: đã tải thì lần mở đầu hiện ngay, không qua khung chờ.
export function loadProductDetail(){
 if(!detail)detail=import('../components/ProductDetail').then(module=>{detailModule=module;return module;},error=>{detail=null;throw error;});
 return detail;
}
export const loadedProductDetail=()=>detailModule;
// Tải sẵn mã trang chi tiết khi trình duyệt rảnh (trang chủ đã hiện sản phẩm) để chạm vào là mở ngay.
export function prefetchProductDetail(){
 if(typeof window==='undefined'||detail||navigator.connection?.saveData)return;
 const run=()=>{loadProductDetail().catch(()=>{});};
 if('requestIdleCallback' in window)window.requestIdleCallback(run,{timeout:4000});else setTimeout(run,2500);
}
export function prepareProductDetail(image){
 if(typeof window==='undefined')return null;
 const loading=loadProductDetail().catch(()=>{});
 const src=productMainImage(image,window.innerWidth);
 if(!src||warmed.has(src)||warmed.size>=32)return loading;
 warmed.add(src);
 const preload=new Image();preload.fetchPriority='high';preload.src=src;
 preload.onerror=()=>warmed.delete(src);
 return loading;
}

// Đang chạy hiệu ứng ảnh bay: bộ chuyển trang chung (StorefrontRouter) nhường, không chạy chồng.
let imageNavigation=false;
export const imageTransitionActive=()=>imageNavigation;

// Ảnh thẻ sản phẩm "bay" thành ảnh lớn ở trang chi tiết (View Transitions API). Trả về true nếu đã tự điều hướng.
export function navigateWithImage(event,{image,img,go}){
 if(typeof document==='undefined'||!document.startViewTransition||!document.documentElement.hasAttribute('data-view-transition'))return false;
 if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return false;
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return false;
 event.preventDefault();
 const ready=Promise.race([prepareProductDetail(image)||Promise.resolve(),new Promise(resolve=>setTimeout(resolve,450))]);
 const progressDone=startProgress();
 ready.then(()=>{
  progressDone();
  if(img)img.style.viewTransitionName='orora-product-image';
  let transition;
  const run=()=>{imageNavigation=true;try{go();}finally{imageNavigation=false;}};
  try{transition=document.startViewTransition(run);}
  catch{if(img)img.style.viewTransitionName='';run();return;}
  transition.finished.catch(()=>{}).finally(()=>{if(img)img.style.viewTransitionName='';});
 });
 return true;
}
