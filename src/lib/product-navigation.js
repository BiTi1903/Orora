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
