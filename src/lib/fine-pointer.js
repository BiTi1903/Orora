import {useSyncExternalStore} from 'react';
// Thiết bị có chuột (rê được): ảnh thứ hai của thẻ sản phẩm chỉ hiện khi rê chuột nên điện thoại không cần tải.
const QUERY='(hover: hover) and (pointer: fine)';
const media=()=>typeof window!=='undefined'&&window.matchMedia?window.matchMedia(QUERY):null;
const subscribe=notify=>{const list=media();list?.addEventListener?.('change',notify);return()=>list?.removeEventListener?.('change',notify);};
export const hasFinePointer=()=>Boolean(media()?.matches);
export default function useFinePointer(){return useSyncExternalStore(subscribe,hasFinePointer,()=>false);}
