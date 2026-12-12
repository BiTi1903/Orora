import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';

const products=Array.from({length:5},(_,i)=>({id:String(i+1),number:String(i+1),name:`Sản phẩm ${i+1}`,slug:`sp-${i+1}`,price:'100000',image:'',description:i===1?'Nội dung mô tả dài để kiểm tra bố cục thẻ sản phẩm.':''}));
async function catalog(page){
 await page.clock.install();
 await mount(page,`import Collection from '/src/components/Collection.jsx';${render('R.createElement(Collection)')}`,{
  'hooks/useHomeContent.js':'export default function home(){return {loading:false,collectionTitle:"Sản phẩm",collectionStyles:{carousel:{autoPlay:false}}}}',
  'hooks/useCategories.js':'export default function categories(){return {categories:[]}}',
  'hooks/useProducts.js':`export default function useProducts(){return {products:${JSON.stringify(products)},loading:false}}`,
 });
 await expect(page.locator('.gallery-slide:not([inert])')).toHaveCount(page.viewportSize().width<=600?1:page.viewportSize().width<=1000?2:3);
 await page.clock.runFor(100);
}
async function gesture(page,points,end='pointerup'){
 await page.locator('.gallery-viewport').evaluate((el,{points,end})=>{
  el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1,pointerType:'touch',clientX:200,clientY:300}));
  for(const [x,y] of points)window.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,pointerType:'touch',clientX:x,clientY:y,cancelable:true}));
  const [x,y]=points.at(-1);window.dispatchEvent(new PointerEvent(end,{pointerId:1,pointerType:'touch',clientX:x,clientY:y}));
 },{points,end});
}
test('rapid next clicks never advance past the cloned end slides',async({page})=>{
 await catalog(page);
 await page.getByRole('button',{name:'Sản phẩm sau',exact:true}).evaluate(button=>{for(let i=0;i<12;i++)button.click();});
 await expect(page.locator('.gallery-slide:not([inert])')).toHaveCount(page.viewportSize().width<=600?1:page.viewportSize().width<=1000?2:3);
 await page.clock.runFor(900);
 await expect(page.locator('.gallery-slide:not([inert])').first()).toContainText('Sản phẩm 1');
 await page.getByRole('button',{name:'Sản phẩm sau',exact:true}).click();
 await expect(page.locator('.gallery-slide:not([inert])').first()).toContainText('Sản phẩm 2');
 await page.clock.runFor(900);
 await fit(page);
});
test('vertical scroll and cancelled horizontal gestures do not change the selected products',async({page})=>{
 await catalog(page);
 await gesture(page,[[180,330],[120,400]]);
 await expect(page.locator('.gallery-slide:not([inert])').first()).toContainText('Sản phẩm 1');
 await gesture(page,[[120,302]],'pointercancel');
 await expect(page.locator('.gallery-slide:not([inert])').first()).toContainText('Sản phẩm 1');
 await gesture(page,[[120,302]]);
 await expect(page.locator('.gallery-slide:not([inert])').first()).toContainText('Sản phẩm 2');
});

test('stationary view links follow swipes and wraparound; the saved option restores sliding links', async ({page}) => {
 await catalog(page);
 const first = page.locator('.gallery-fixed-links .buy-button').first();
 await expect(first).toHaveAttribute('href','/product/san-pham-1');
 await gesture(page,[[120,302]]);
 await expect(first).toHaveAttribute('href','/product/san-pham-2');
 await page.getByRole('button',{name:'Xem Sản phẩm 5',exact:true}).click();
 await page.getByRole('button',{name:'Sản phẩm sau',exact:true}).click();
 await expect(first).toHaveAttribute('href','/product/san-pham-1');
 await page.clock.runFor(900);
 await expect(first).toHaveAttribute('href','/product/san-pham-1');
 await page.route('**/src/hooks/useHomeContent.js*',route=>route.fulfill({contentType:'application/javascript',body:
  'export default function home(){return {loading:false,collectionStyles:{carousel:{autoPlay:false,stationaryView:false,stationaryCart:false}},productCardStyles:{imageLayout:{mobileWidthPercent:92}}}}'}));
 await page.reload();
 await expect(page.locator('.gallery-fixed-links')).toHaveCount(0);
 const slide = page.locator('.gallery-slide:not([inert])').first();
 await expect(slide.locator('.buy-button')).toHaveAttribute('href','/product/san-pham-1');
 if(page.viewportSize().width<=768) {
  const card=await slide.boundingBox(),image=await slide.locator('.gallery-image').boundingBox();
  expect(Math.abs(image.width-card.width*.92)).toBeLessThan(1);
 }
});

test('fixed actions stay on the visible product while a transition starts',async({page})=>{
 await catalog(page);
 const view=page.locator('.gallery-fixed-links .buy-button').first();
 const cart=page.locator('.gallery-fixed-links .card-cart-button').first();
 // Read at the moment the track starts, before the first card leaves its slot.
 const link=await page.locator('.gallery-viewport').evaluate(el=>new Promise(resolve=>{
  const track=el.querySelector('.gallery-track');
  track.addEventListener('transitionrun',event=>{
   if(event.target!==track)return;
   resolve(el.querySelector('.gallery-fixed-links .buy-button').getAttribute('href'));
  });
  el.querySelector('.gallery-nav.next').click();
 }));
 expect(link).toBe('/product/san-pham-1');
 await expect(view).toHaveAttribute('href','/product/san-pham-2');
 await expect(cart).toHaveAccessibleName(/Sản phẩm 2/);
});

test('a tap between paint and the visibility callback uses the centered item for both actions',async({page})=>{
 await catalog(page);
 const result=await page.locator('.gallery-viewport').evaluate(el=>{
  const track=el.querySelector('.gallery-track');
  const step=track.firstElementChild.getBoundingClientRect().width+parseFloat(getComputedStyle(track).columnGap);
  track.style.transition='none';
  // Simulate a compositor update and click in the same task, ahead of the observer.
  const result={};
  window.addEventListener('orora-cart-add',event=>{result.id=event.detail.id},{once:true});
  track.style.transform='translateX('+(-step)+'px)';
  el.querySelector('.gallery-fixed-links .card-cart-button').click();
  track.style.transform='translateX('+(-2*step)+'px)';
  document.addEventListener('click',event=>{result.href=event.target.getAttribute('href')},{once:true});
  el.querySelector('.gallery-fixed-links .buy-button').click();
  return result;
 });
 expect(result).toEqual({id:'2',href:'/product/san-pham-3'});
});
