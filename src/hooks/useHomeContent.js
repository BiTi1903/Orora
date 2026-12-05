import {useMemo,useSyncExternalStore} from 'react';
import {createHomeStore} from '../lib/home-store';
import {storefrontReady} from '../lib/storefront-ready';
import {loadContentFonts} from '../lib/font-loading';
import {useLocale,localizeHomeContent} from '../lib/i18n';
import {applyBrandTypography} from '../lib/brand-typography';
const store=createHomeStore({
 listen:(next,error)=>{
  let cancelled=false,stop;
  // Trang chủ: đợi Hero vẽ xong mới tải Firebase (lib/storefront-ready); trang khác tải ngay.
  storefrontReady().then(()=>cancelled?null:import('../lib/live-home-client')).then(module=>{if(module&&!cancelled)stop=module.listenHome(next,error);}).catch(()=>{if(!cancelled)error();});
  return()=>{cancelled=true;stop?.();};
 },
 bootstrap:()=>typeof window!=='undefined'?window.__ororaShellPromise:null,
 onContent:loadContentFonts,
});
export default function useHomeContent({raw=false}={}){
 const snapshot=useSyncExternalStore(store.subscribe,store.getSnapshot,store.getSnapshot);
 const locale=useLocale();
 const isAdmin=typeof window!=='undefined'&&window.location?.pathname?.startsWith('/admin');
 return useMemo(()=>{
  const localized=(raw||isAdmin||locale==='vi')?snapshot:localizeHomeContent(snapshot,locale);
  if(raw)return localized;
  // Font chữ toàn site (mặc định): áp lúc hiển thị, dữ liệu đã lưu giữ nguyên.
  const typed=applyBrandTypography(localized,localized?.navStyles?.surfaces);
  if(typed!==localized)loadContentFonts({display:{fontFamily:localized?.navStyles?.surfaces?.fontDisplay},body:{fontFamily:localized?.navStyles?.surfaces?.fontBody}});
  return typed;
 },[snapshot,locale,raw,isAdmin]);
}
