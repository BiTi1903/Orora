import {test,expect} from '@playwright/test';
import {mount,render} from './fixtures';

const modules={
 'hooks/useHomeContent.js':'export default function home(){return {loading:false,navStyles:{cart:{desktopPlacement:"bottom"},mobile:{showBottomBar:true,safariLayout:"bar",afterTicker:false}}}}',
 'hooks/useProducts.js':'export default function products(){return {products:[],loading:false}}',
};
const fixture=`import {flushSync} from '/qa/runtime.js';window.__flushSync=flushSync;import Cart from '/src/components/ShopCart.jsx';import Nav from '/src/components/MobileShopNav.jsx';${render("R.createElement(R.Fragment,null,R.createElement('main',{style:{height:2400}},'Nội dung'),R.createElement(Cart),R.createElement(Nav))")}`;

async function mountPausedCart(page,withoutSource=false,extraModules={}){
 await page.addInitScript(()=>{
  const animate=Element.prototype.animate;
  Element.prototype.animate=function(...args){
   const animation=animate.apply(this,args);
   if(this.matches('.shop-cart'))animation.pause();
   return animation;
  };
 });
 await mount(page,fixture,{...modules,...extraModules});
 if(page.viewportSize().width<=768)await page.evaluate(()=>window.scrollTo(0,200));
 const trigger=page.locator('[data-cart-target]:visible').last();
 await expect(trigger).toBeVisible();
 const source=await trigger.boundingBox();
 if(withoutSource)await page.evaluate(()=>window.dispatchEvent(new CustomEvent('orora-cart-open')));else await trigger.click();
 const cart=page.getByRole('dialog',{name:'Giỏ hàng',exact:true});
 await expect(cart).toHaveCount(1);
 if(page.viewportSize().width<=768)await expect(page.locator('.mobile-shop-nav')).toBeVisible();
 return {cart,source};
}

async function sample(cart,progress){
 return cart.evaluate((dialog,progress)=>{
  const animation=dialog.getAnimations()[0];
  animation.currentTime=Number(animation.effect.getTiming().duration)*progress;
  const style=getComputedStyle(dialog),matrix=new DOMMatrixReadOnly(style.transform),box=dialog.getBoundingClientRect();
  return {scale:matrix.a,x:box.x+box.width/2,y:box.y+box.height/2,cssScale:style.scale,animations:dialog.getAnimations().length};
 },progress);
}

// Giỏ mở từ dưới lên trên cả điện thoại và máy tính (tùy chọn).
test('cart slides up from the bottom edge without scaling',async({page})=>{
 const {cart}=await mountPausedCart(page);
 const first=await sample(cart,0),mid=await sample(cart,.5),end=await sample(cart,1);
 const axis='y',dimension='height';
 const box=await cart.boundingBox();
 expect(first.scale).toBe(1);
 expect(first[axis]).toBeGreaterThan(mid[axis]);
 expect(mid[axis]).toBeGreaterThan(end[axis]);
 expect(end[axis]+box[dimension]/2).toBeCloseTo(page.viewportSize()[dimension],0);
});

for(const progress of [.38,1])test(`cart reverses the same motion back to the screen edge when closed at ${progress}`,async({page})=>{
 const {cart}=await mountPausedCart(page);
 await sample(cart,progress);
 if(progress===1)await cart.evaluate(dialog=>dialog.getAnimations()[0].finish());
 // Calling the real close control in-page also covers closing mid-animation.
 await cart.getByRole('button',{name:'Đóng cửa sổ',exact:true}).evaluate(button=>button.click());
 await expect.poll(()=>cart.evaluate(dialog=>dialog.getAnimations()[0]?.playbackRate)).toBe(-1);
 // A queued forward finish event must not remove the dialog during its return.
 await cart.evaluate(dialog=>{const animation=dialog.getAnimations()[0];animation.pause();animation.dispatchEvent(new Event('finish'));});
 await expect(cart).toHaveCount(1);
 const returned=await cart.evaluate(dialog=>{
  const animation=dialog.getAnimations()[0];animation.pause();animation.currentTime=0;
  const box=dialog.getBoundingClientRect();
  return {x:box.x+box.width/2,y:box.y+box.height/2,scale:new DOMMatrixReadOnly(getComputedStyle(dialog).transform).a};
 });
 expect(returned.scale).toBe(1);
 const viewport=page.viewportSize();
 expect(returned.y).toBeGreaterThan(viewport.height);
 await cart.evaluate(dialog=>dialog.getAnimations()[0].finish());
 await expect(cart).toHaveCount(0);
});

test('reduced motion opens and closes the cart without the spring',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await mount(page,fixture,modules);
 if(page.viewportSize().width<=768)await page.evaluate(()=>window.scrollTo(0,200));
 await page.locator('[data-cart-target]:visible').last().click();
 const cart=page.getByRole('dialog',{name:'Giỏ hàng',exact:true});await expect(cart).toBeVisible();
 expect(await cart.evaluate(dialog=>dialog.getAnimations().length)).toBe(0);
 await cart.getByRole('button',{name:'Đóng cửa sổ',exact:true}).click();await expect(cart).toHaveCount(0);
});

for(const progress of [.12,.38,.7])test(`closing a running cart at ${progress} keeps its current frame`,async({page})=>{
 const {cart}=await mountPausedCart(page);
 await sample(cart,progress);
 await cart.evaluate(async dialog=>{const animation=dialog.getAnimations()[0];animation.play();await animation.ready;});
 const frames=await cart.evaluate(async dialog=>{
  const animation=dialog.getAnimations()[0];
  // Safari's compositor may advance within this task. Freeze the current
  // opening frame so the before/after continuity comparison uses one instant.
  animation.pause();await animation.ready;
  const read=()=>({time:animation.currentTime,transform:getComputedStyle(dialog).transform,opacity:getComputedStyle(dialog).opacity});
  const before=read();
  window.__flushSync(()=>dialog.querySelector('.orora-modal-heading button').click());
  return {before,after:read(),animations:dialog.getAnimations().length};
 });
 expect(frames.animations).toBe(1);
 expect(frames.after.transform).toBe(frames.before.transform);
 expect(frames.after.opacity).toBe(frames.before.opacity);
 const scales=await cart.evaluate(dialog=>{
  const animation=dialog.getAnimations()[0];animation.pause();
  const start=animation.currentTime;
  return Array.from({length:31},(_,index)=>{animation.currentTime=start*(1-index/30);return new DOMMatrixReadOnly(getComputedStyle(dialog).transform).a;});
 });
 for(let index=1;index<scales.length;index++)expect(scales[index]).toBeLessThanOrEqual(scales[index-1]+.00001);
 await cart.evaluate(dialog=>dialog.getAnimations()[0].finish());
 await expect(cart).toHaveCount(0);
});

test('cart opened without source still uses one reversible slide from the screen edge',async({page})=>{
 const {cart}=await mountPausedCart(page,true);
 const start=await sample(cart,0);
 expect(start.animations).toBe(1);expect(start.cssScale).toBe('none');
 expect(start.scale).toBe(1);
 await sample(cart,.3);
 await cart.getByRole('button',{name:'Đóng cửa sổ',exact:true}).evaluate(button=>button.click());
 await expect(cart).toHaveCount(0);
});

test('closing before the first opening frame removes the cart without jumping to the end',async({page})=>{
 const {cart}=await mountPausedCart(page);
 await sample(cart,0);
 await cart.getByRole('button',{name:'Đóng cửa sổ',exact:true}).evaluate(button=>button.click());
 await expect(cart).toHaveCount(0);
});

// Admin › Giỏ hàng trên máy tính mở kiểu "Trượt từ mép phải": máy tính giữ ngăn kéo bên phải, điện thoại vẫn từ dưới lên.
test('Admin can keep the desktop cart sliding in from the right edge',async({page})=>{
 const {cart}=await mountPausedCart(page,false,{'hooks/useHomeContent.js':'export default function home(){return {loading:false,navStyles:{cart:{desktopPlacement:"right"},mobile:{showBottomBar:true,safariLayout:"bar",afterTicker:false}}}}'});
 const mobile=page.viewportSize().width<=768;
 const first=await sample(cart,0),end=await sample(cart,1);
 const axis=mobile?'y':'x',dimension=mobile?'height':'width';
 const box=await cart.boundingBox();
 expect(first[axis]).toBeGreaterThan(end[axis]);
 expect(end[axis]+box[dimension]/2).toBeCloseTo(page.viewportSize()[dimension],0);
 if(!mobile)expect(box.height).toBeCloseTo(page.viewportSize().height,0);
});
