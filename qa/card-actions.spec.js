import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';
const products=Array.from({length:6},(_,i)=>({id:String(i+1),name:i%2?'Whip Care - Bodyplex':'White Gel - Bodyplex',description:'Chăm sóc dịu nhẹ mỗi ngày, dưỡng sáng và làm sạch.',price:String(349000+i*10000),image:`/gallery${i%3+1}.jpg`}));
test('real card action styles keep View and cart contained and equal height in carousel and grid',async({page})=>{
 await mount(page,`import Collection from '/src/components/Collection.jsx';import Glass from '/src/components/MobileGlass.jsx';import '/src/styles/shop-cart.css';${render('R.createElement(R.Fragment,null,R.createElement(Glass),R.createElement(Collection))')}`,{'hooks/useHomeContent.js':`export default function home(){return {loading:false,collectionTitle:'Khám phá',collectionHighlight:'BODYPLEX',collectionStyles:{carousel:{autoPlay:false}},productCardStyles:{name:{fontSize:28,mobileFontSize:24},description:{fontSize:14,mobileFontSize:14},price:{fontSize:20,mobileFontSize:18},button:{fontSize:12,mobileFontSize:12}}}}`,'hooks/useCategories.js':'export default function cats(){return {categories:[]}}','hooks/useProducts.js':`export default function products(){return {products:${JSON.stringify(products)},loading:false}}`});
 const check=async selector=>{const cards=page.locator(selector);await expect(cards.first()).toBeVisible();for(const card of await cards.all()){const box=await card.boundingBox(),view=await card.locator('.buy-button').boundingBox(),cart=await card.locator('.card-cart-button').boundingBox();expect(view.height).toBeGreaterThanOrEqual(43);expect(view.height).toBeLessThanOrEqual(45);expect(cart.height).toBeCloseTo(44,0);expect(view.x).toBeGreaterThanOrEqual(box.x-1);expect(cart.x+cart.width).toBeLessThanOrEqual(box.x+box.width+1);if(page.viewportSize().width<=768){const price=await card.locator('.product-price').boundingBox();expect(price.x+price.width).toBeLessThanOrEqual(cart.x-4);expect(Math.abs(price.y+price.height/2-cart.y-cart.height/2)).toBeLessThan(1);expect(view.y).toBeGreaterThanOrEqual(cart.y+cart.height+7);}else{expect(view.x+view.width).toBeLessThanOrEqual(cart.x-4);expect(Math.abs(view.y-cart.y)).toBeLessThan(1);}}};
 await expect(page.locator('.gallery-slide:not([inert]) .gallery-item')).toHaveCount(page.viewportSize().width<=600?1:page.viewportSize().width<=1000?2:3);await page.locator('.gallery-viewport').scrollIntoViewIfNeeded();const fixed=page.locator('.gallery-fixed-links .buy-button').first();
 await expect(fixed).toBeVisible();
 const before=await fixed.boundingBox(),previous=await fixed.getAttribute('href');
 await fixed.evaluate(el=>window.__fixedView=el);
 await page.getByRole('button',{name:'Sản phẩm sau',exact:true}).click();
 await expect(fixed).not.toHaveAttribute('href',previous);
 await expect(fixed).toHaveAttribute('href',await page.locator('.gallery-slide:not([inert]) .gallery-name-link').first().getAttribute('href'));
 expect(await fixed.evaluate(el=>el===window.__fixedView)).toBe(true);
 const after=await fixed.boundingBox();expect(after.x).toBeCloseTo(before.x,0);expect(after.y).toBeCloseTo(before.y,0);
if(page.viewportSize().width===1440)await page.screenshot({path:'/tmp/desktop-products-balanced.png'});if(page.viewportSize().width===390)await page.screenshot({path:'/tmp/product-carousel-fixed.png'});
 await page.getByRole('button',{name:'Dạng lưới',exact:true}).click();await check('.catalog-product-grid .gallery-item');await fit(page);if(page.viewportSize().width===390)await page.screenshot({path:'/tmp/product-grid-fixed.png'});if(page.viewportSize().width===1440){await page.setViewportSize({width:1024,height:1000});await page.getByRole('button',{name:'Dạng trượt',exact:true}).click();await expect(page.locator('.gallery-fixed-links .buy-button')).toHaveCount(3);await fit(page);}
});

test('mobile chat hint stays out of product price and action areas',async({page})=>{
 await page.clock.install();await mount(page,`import Hint from '/src/components/ChatHint.jsx';import '/src/styles/chat-button.css';function Fixture(){const anchor=R.useRef(null);return R.createElement(R.Fragment,null,R.createElement('div',{className:'product-card-actions',id:'obstacle',style:{position:'fixed',top:0,left:0,width:100,height:44}}),R.createElement('div',{className:'orora-chat-launcher',style:{bottom:200}},R.createElement('button',{ref:anchor,style:{width:52,height:52}},'Chat'),R.createElement(Hint,{anchor,settings:{hintEnabled:true,hintDelay:0,hintDuration:30,hintText:'Bạn cần tư vấn? Nhắn ORORA nhé!'}})))};${render('R.createElement(Fixture)')}`);
 const hint = page.locator('.orora-chat-hint');
 await expect(hint).toBeVisible();
 const mobile = page.viewportSize().width <= 768;
 for (const className of ['product-card-actions', 'product-information']) {
   // Detail content mounts asynchronously. Exercise both insertion and scrolling away.
   await page.evaluate(name => {
     const rect = document.querySelector('.orora-chat-hint').getBoundingClientRect();
     const old = document.getElementById('obstacle');
     const box = old.cloneNode(false);
     box.className = name;
     Object.assign(box.style, {
       left: rect.x + 'px', top: rect.y + 'px',
       width: rect.width + 'px', height: rect.height + 'px',
     });
     old.replaceWith(box);
   }, className);
   await page.clock.runFor(60);
   if (mobile) await expect(hint).toBeHidden();
   else await expect(hint).toBeVisible();
   await page.locator('#obstacle').evaluate(el => { el.style.top = '0px'; });
   await page.clock.runFor(60);
   await expect(hint).toBeVisible();
 }
});

test('desktop hover reveals the sharp loaded alternate product image', async ({page}) => {
 test.skip(page.viewportSize().width < 1200, 'Desktop image sizing');
 await page.route('https://res.cloudinary.com/**', route => route.fulfill({
  contentType:'image/svg+xml',
  body:'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200"><rect width="1200" height="1200" fill="pink"/></svg>',
 }));
 await mount(page, `import Card from '/src/components/ProductCard.jsx';${render('R.createElement(Card,{image:"/gallery1.jpg",secondaryImage:"https://res.cloudinary.com/orora/image/upload/v1/alternate.jpg",name:"ORORA",slug:"gel"})')}`);
 const alternate = page.locator('.gallery-image-secondary');
 await expect(alternate).toHaveAttribute('data-ready','true');
 await expect(alternate).toHaveCSS('opacity','0');
 await page.locator('.gallery-image').hover();
 await expect(alternate).toHaveCSS('opacity','1');
 await expect(alternate).toHaveCSS('transform','none');
 expect(await alternate.evaluate(img => img.currentSrc)).toContain('q_auto:best');
});
