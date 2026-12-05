import {useCallback,useEffect,useMemo,useState} from 'react';
import {useLocale,localizeProduct} from '../lib/i18n';
import {storefrontReady} from '../lib/storefront-ready';
const CACHE_TTL=30000;
let cached=null;
const freshCache=()=>cached&&Date.now()-cached.at<CACHE_TTL?cached.products:null;

export default function useProducts({enabled=true,raw=false}={}){
 const locale=useLocale();
 const isAdmin=typeof window!=='undefined'&&window.location?.pathname?.startsWith('/admin');
 const [state,setState]=useState(()=>{
  const hit=enabled?freshCache():null;
  return hit?{products:hit,loaded:true,error:null}:{products:[],loaded:false,error:null};
 });
 const [version,setVersion]=useState(0);
 const retry=useCallback(()=>{cached=null;setState(previous=>({...previous,loaded:false,error:null}));setVersion(value=>value+1);},[]);
 const cacheHit=enabled&&version===0&&!state.loaded?freshCache():null;
 useEffect(()=>{
  if(!enabled||cacheHit)return;
  if(version===0&&state.loaded&&freshCache())return;
  let alive=true;
  storefrontReady().then(()=>import('../lib/api')).then(({getPublicProducts})=>getPublicProducts()).then(list=>{
   if(!Array.isArray(list))throw new Error('Invalid product catalog');
   const active=list.filter(product=>product.active!==false);
   cached={products:active,at:Date.now()};
   if(alive)setState({products:active,loaded:true,error:null});
  }).catch(error=>{if(alive)setState(previous=>({...previous,loaded:true,error}));});
  return()=>{alive=false;};
 },[enabled,version,cacheHit,state.loaded]);
 const rawProducts=cacheHit||state.products;
 const products=useMemo(()=>(raw||isAdmin||locale==='vi')?rawProducts:rawProducts.map(p=>localizeProduct(p,locale)),[rawProducts,locale,raw,isAdmin]);
 const loaded=Boolean(cacheHit)||state.loaded;
 return {products,loading:enabled&&!loaded,error:enabled?state.error:null,retry};
}
