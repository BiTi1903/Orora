import {useMemo,useSyncExternalStore} from 'react';
import {createHomeStore} from '../lib/home-store';
import {storefrontReady} from '../lib/storefront-ready';
import {loadContentFonts} from '../lib/font-loading';
import {useLocale,localizeHomeContent} from '../lib/i18n';
import {applyBrandTypography} from '../lib/brand-typography';
const variants=new WeakMap();
const store=createHomeStore({
 listen:(next,error)=>{
  let cancelled=false,stop;
  // Trang chủ ưu tiên vẽ Hero từ dữ liệu đầu trang.
  storefrontReady().then(()=>cancelled?null:import('../lib/live-home-client')).then(module=>{if(module&&!cancelled)stop=module.listenHome(next,error);}).catch(()=>{if(!cancelled)error();});
  return()=>{cancelled=true;stop?.();};
 },
 bootstrap:()=>typeof window!=='undefined'?window.__ororaShellPromise:null,

});
export default function useHomeContent({raw=false}={}){
 const snapshot=useSyncExternalStore(store.subscribe,store.getSnapshot,store.getSnapshot);
 const locale=useLocale();
 const isAdmin=typeof window!=='undefined'&&window.location?.pathname?.startsWith('/admin');
 return useMemo(()=>{
  const key = [raw,isAdmin,locale].join("/");
  if (!variants.has(snapshot)) variants.set(snapshot,new Map());
  const cache = variants.get(snapshot);
  if (cache.has(key)) return cache.get(key);
  const localized=(raw||isAdmin||locale==='vi')?snapshot:localizeHomeContent(snapshot,locale);
  if(raw) {
    loadContentFonts(localized);
    cache.set(key,localized);
    return localized;
  }
  // Font chữ toàn site (mặc định): áp lúc hiển thị, dữ liệu đã lưu giữ nguyên.
  const content = isAdmin || localized.shopLinks?.checkoutEnabled === true ? localized :
    {...localized, shopLinks:{...localized.shopLinks, checkoutEnabled:false}};
  const typed=applyBrandTypography(content,localized?.navStyles?.surfaces);
  loadContentFonts(typed);
  if(typed!==content)loadContentFonts({display:{fontFamily:localized?.navStyles?.surfaces?.fontDisplay},body:{fontFamily:localized?.navStyles?.surfaces?.fontBody}});
  cache.set(key,typed);
  return typed;
 },[snapshot,locale,raw,isAdmin]);
}
