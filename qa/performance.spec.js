import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';
const errorsByPage=new WeakMap();
test.beforeEach(({page})=>{const errors=[];errorsByPage.set(page,errors);page.on('pageerror',error=>errors.push(error.message));});
test.afterEach(({page})=>expect(errorsByPage.get(page)).toEqual([]));
test('HTML discovers the correct hero image before the app bundle finishes loading',async({page})=>{
 let releaseMain;
 await page.route('**/src/main.jsx*',async route=>{await new Promise(resolve=>releaseMain=resolve);await route.fulfill({contentType:'application/javascript',body:'window.__mainReady=true;'});});
 await page.route('**/fonts.googleapis.com/**',route=>route.fulfill({contentType:'text/css',body:''}));
 await page.route('**/api/storefront-shell',route=>route.fulfill({json:{content:{heroTitle:'ORORA'},images:{desktop:'/hero-desktop.svg',mobile:'/hero-mobile.svg'}}}));
 await page.route('**/hero-*.svg',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900"><rect width="100%" height="100%" fill="pink"/></svg>'}));
 const expected=page.viewportSize().width<=600?'hero-mobile.svg':'hero-desktop.svg';
 const request=page.waitForRequest(req=>req.url().endsWith(expected));
 await page.goto('/',{waitUntil:'commit'});await request;
 expect(await page.evaluate(()=>window.__mainReady)).toBeUndefined();
 await expect.poll(()=>typeof releaseMain).toBe('function');releaseMain();await page.waitForFunction(()=>window.__mainReady===true);
});
test('first-screen copy is visible from the early shell and mobile uses the smaller fallback image',async({page})=>{
 await page.route('**/res.cloudinary.com/**',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900"/>'}));
 await mount(page,`import Hero from '/src/components/Hero.jsx';${render('R.createElement(Hero)')}`,{'hooks/useHomeContent.js':`export default function home(){return {loading:true,shellReady:true,heroTitle:'ORORA',heroDescription:'Chăm sóc cơ thể mỗi ngày',heroImage:'https://res.cloudinary.com/demo/image/upload/v1/hero.jpg',heroButtonText:'Khám phá',shopButtonText:'Sản phẩm'}}`});
 await expect(page.getByRole('heading',{name:'ORORA',exact:true})).toBeVisible();
 expect(await page.locator('.hero-letter').first().evaluate(node=>getComputedStyle(node).opacity)).toBe('1');
 await expect(page.getByRole('button',{name:/^(Tắt|Bật) hiệu ứng$/})).toHaveCount(0);
 await page.emulateMedia({reducedMotion:'reduce'});
 expect(await page.locator('.description').evaluate(node=>getComputedStyle(node).animationName)).toBe('none');
 expect(await page.locator('.hero-media img').evaluate(node=>node.currentSrc)).toContain(page.viewportSize().width<=600?'w_480':page.viewportSize().width<=960?'w_960':'w_1440');await fit(page);
});
test('carousel controls are exposed to assistive tools and offscreen slides are inert',async({page})=>{
 const products=Array.from({length:5},(_,i)=>({id:String(i+1),number:String(i+1),name:`SP ${i+1}`,slug:`sp-${i+1}`,price:'100000',image:'',description:i===1?'Mô tả dài để kiểm tra các nút được căn cùng một hàng dù nội dung sản phẩm có nhiều dòng hơn sản phẩm khác.':''}));
 await mount(page,`import Collection from '/src/components/Collection.jsx';${render('R.createElement(Collection)')}`,{
  'hooks/useHomeContent.js':'export default function home(){return {loading:false,collectionTitle:"Sản phẩm"}}',
  'hooks/useCategories.js':'export default function cats(){return {categories:[]}}',
  'hooks/useProducts.js':`export default function products(){return {products:${JSON.stringify(products)},loading:false}}`,
 });
 const perView=page.viewportSize().width<=600?1:page.viewportSize().width<=1000?2:3;
 await expect(page.locator('.gallery-slide:not([inert])')).toHaveCount(perView);
 await expect(page.locator('[aria-hidden="true"] button')).toHaveCount(0);
 await expect(page.locator('.gallery-fixed-links .buy-button')).toHaveCount(perView);
 const positions=await page.locator('.gallery-fixed-links .buy-button').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().bottom));
 expect(Math.max(...positions)-Math.min(...positions)).toBeLessThan(2);
 const card=await page.locator('.gallery-slide:not([inert]) .gallery-image').first().boundingBox();
 const arrow=await page.getByRole('button',{name:'Sản phẩm sau',exact:true}).boundingBox();
 expect(Math.abs(arrow.y+arrow.height/2-card.y-card.height/2)).toBeLessThan(2);

 const controls=page.getByRole('group',{name:'Chọn sản phẩm',exact:true});await expect(controls.getByRole('button')).toHaveCount(5);
 await controls.getByRole('button',{name:'Xem SP 5',exact:true}).click();await expect(controls.getByRole('button',{name:'Xem SP 5',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.gallery-slide:not([inert])')).toHaveCount(perView);await fit(page);
});

test('real app paints the cached public hero while realtime data is still pending, then accepts fresh CMS content',async({page})=>{
 const content={heroTitle:'ORORA',heroDescription:'Nội dung đầu trang sớm',heroImage:'/early-hero.svg',navLogo:'ORORA',marqueeWords:['Chăm sóc toàn diện','Lành tính'],heroButtonText:'Khám phá',shopButtonText:'Sản phẩm',sectionVisibility:{about:false,collection:false,productneeds:false,philosophy:false,features:false,reviews:false,newsletter:false,footer:false,ticker:true}};
 await page.route('**/api/storefront-shell',route=>route.fulfill({json:{content,images:{desktop:'/early-hero.svg',mobile:'/early-hero.svg'}}}));
 await page.route('**/api/analytics',route=>route.fulfill({status:204,body:''}));
 await page.route('**/early-hero.svg',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900"><rect width="100%" height="100%" fill="pink"/></svg>'}));
 await page.route('**/fonts.googleapis.com/**',route=>route.fulfill({contentType:'text/css',body:''}));
 await page.route('**/src/lib/live-home-client.js*',route=>route.fulfill({contentType:'application/javascript',body:'export function listenHome(next){window.__publishHome=next;return()=>{}};export function listenCategories(next){next([]);return()=>{}}'}));
 await page.goto('/');await expect(page.getByRole('heading',{name:'ORORA',exact:true})).toBeVisible();await expect(page.getByText('Nội dung đầu trang sớm',{exact:true})).toBeVisible();
 await expect(page.locator('.marquee')).toBeVisible();
 const firstHeight=await page.locator('.home-first-screen').evaluate(node=>node.getBoundingClientRect().height);
 await page.waitForFunction(()=>typeof window.__publishHome==='function');await page.evaluate(value=>window.__publishHome({...value,heroDescription:'Nội dung mới từ CMS'}),content);
 await expect(page.getByText('Nội dung mới từ CMS',{exact:true})).toBeVisible();
 expect(Math.abs(await page.locator('.home-first-screen').evaluate(node=>node.getBoundingClientRect().height)-firstHeight)).toBeLessThan(2);await fit(page);
});

 test('story keeps one entrance layer and mobile does not install scrubbed page animations',async({page})=>{
 await mount(page,`import {startHomeAnimations} from '/src/lib/home-animations.js';document.getElementById('root').innerHTML='<div id="scene"><div style="height:1800px"></div><section class="about"><div class="about-content"><div class="reveal">Story</div></div></section><div class="gallery-item">Product</div></div>';window.stopAnimations=startHomeAnimations(document.getElementById('scene'));`);
 expect(await page.locator('.about-content').evaluate(node=>node.style.transform)).toBe('');
 if(page.viewportSize().width<=768)expect(await page.locator('.gallery-item').evaluate(node=>node.style.transform)).toBe('');
 await page.evaluate(()=>window.stopAnimations());
 });

test('detail image is eager, high priority and appropriately sized for the viewport',async({page})=>{
 await page.route('**/res.cloudinary.com/**',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"/>'}));
 await mount(page,`import Detail from '/src/components/ProductDetail.jsx';${render(`R.createElement(Detail,{preview:true,previewProduct:{id:'1',name:'Kiểm tra ảnh',image:'https://res.cloudinary.com/demo/image/upload/v1/product.jpg',price:'409000'}})`)}`,{'hooks/useHomeContent.js':'export default function home(){return {loading:false}}'});
 const image=page.locator('.product-detail-main-img');await expect(image).toBeVisible();
 await expect(image).toHaveAttribute('loading','eager');await expect(image).toHaveAttribute('fetchpriority','high');
 const width=page.viewportSize().width;await expect(image).toHaveAttribute('src',new RegExp(`w_${width<=600?800:width<=1200?1200:1800}`));
});

test('slideshow waits until it is visible before loading extra images or autoplaying',async({page})=>{
 await mount(page,`import Slides from '/src/components/ProductSlideshow.jsx';${render(`R.createElement('div',null,R.createElement('div',{style:{height:'2400px'}}),R.createElement('div',{style:{height:320,width:260,position:'relative'}},R.createElement(Slides,{images:['/preview/product.svg?one','/preview/product.svg?two','/preview/product.svg?three'],interval:200})))`)}`);
 const images=page.locator('.product-slideshow img');await expect(images).toHaveCount(3);
 await expect(images.nth(1)).not.toHaveAttribute('src',/./);await expect(images.nth(2)).not.toHaveAttribute('src',/./);
 await page.locator('.product-slideshow').scrollIntoViewIfNeeded();
 await expect(images.nth(1)).toHaveAttribute('src',/two/);await expect(images.nth(2)).toHaveAttribute('src',/three/);
 await expect(page.locator('.product-slideshow-dots button[aria-pressed="true"]')).not.toHaveAttribute('aria-label','Ảnh 1');
});

test('mobile preload and responsive hero share one correctly sized image request',async({browser,baseURL})=>{
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1.75,baseURL});
 const page=await context.newPage();
 const {publicHomeShell}=await import('../src/lib/home-shell.js');
 const payload=publicHomeShell({heroTitle:'ORORA',heroImage:'https://res.cloudinary.com/demo/image/upload/v1/hero.jpg',sectionVisibility:{about:false,collection:false,productneeds:false,philosophy:false,features:false,reviews:false,newsletter:false,footer:false,ticker:false}});
 const images=[];
 await page.route('**/api/storefront-shell',route=>route.fulfill({json:payload}));
 await page.route('**/api/analytics',route=>route.fulfill({status:204,body:''}));
 await page.route('**/src/lib/live-home-client.js*',route=>route.fulfill({contentType:'application/javascript',body:'export function listenHome(){return()=>{}};export function listenCategories(next){next([]);return()=>{}}'}));
 await page.route('**/res.cloudinary.com/**',route=>{images.push(route.request().url());return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"/>'});});
 await page.goto('/');await expect(page.locator('.hero-media')).toHaveClass(/is-ready/);
 expect(await page.locator('.hero-media img').evaluate(node=>node.currentSrc)).toContain('w_800');
 expect(images).toHaveLength(1);expect(images[0]).toContain('w_800');
 await context.close();
});

test('below-fold scroll runtime is not requested before the visitor scrolls',async({page})=>{
 let requests=0;
 await page.route('**/src/lib/home-animations*',route=>{requests++;return route.fulfill({contentType:'application/javascript',body:'export function startHomeAnimations(){window.__effectsStarted=true;return()=>{}}'});});
 await page.route('**/api/analytics',route=>route.fulfill({status:204,body:''}));
 await mount(page,`import App from '/src/App.jsx';${render('R.createElement(App)')}`,{
  'hooks/useHomeContent.js':`export default function home(){return {loading:false,heroTitle:'ORORA',chatSettings:{enabled:false},sectionVisibility:{navbar:false,about:false,collection:false,productneeds:false,philosophy:false,features:false,reviews:false,newsletter:false,footer:false,ticker:false}}}`,
 });
 await expect(page.locator('.hero')).toBeVisible();expect(requests).toBe(0);
 await page.evaluate(()=>{const spacer=document.createElement('div');spacer.style.height='2400px';document.body.append(spacer);window.scrollTo(0,300);});
 if(page.viewportSize().width>768)await expect.poll(()=>requests).toBe(1);
 else expect(requests).toBe(0);
});

test('pink story rises and product photos stay horizontally aligned with scrolling', async ({page})=>{
 await mount(page,`import '/src/styles/extras.css';import '/src/styles/collection.css';import '/src/styles/about.css';
 document.documentElement.dataset.ororaLayout='pink';
 const host=document.getElementById('root');
 host.innerHTML='<div style="height:90vh"></div><section class="about"><div class="about-image-wrapper"><div class="product-slideshow"><img alt="Story"></div></div></section><section class="collection"><div class="gallery-image"><div class="product-slideshow"><img alt="Product"></div></div></section><div style="height:110vh"></div>';`);
 const story=page.getByAltText('Story'),product=page.getByAltText('Product');
 const scrollToPhoto=photo=>photo.evaluate(img=>window.scrollTo({top:img.closest('section').offsetTop-innerHeight*.75,behavior:'instant'}));
 await scrollToPhoto(story);
 const vertical=()=>story.evaluate(img=>parseFloat(getComputedStyle(img).translate.split(' ')[1])||0);
 await expect.poll(vertical).not.toBe(0);
 const start=await vertical();
 await page.evaluate(()=>window.scrollBy({top:250,behavior:'instant'}));
 await expect.poll(vertical).toBeLessThan(start);
 await scrollToPhoto(product);
 await expect(product).toHaveCSS('translate','none');
 await page.evaluate(()=>window.scrollBy({top:250,behavior:'instant'}));
 await expect(product).toHaveCSS('translate','none');
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(story).toHaveCSS('translate','none');
});

test('hero and ticker pause offscreen and resume when revisited',async({page})=>{
 const markup="R.createElement(R.Fragment,null,R.createElement(Hero),R.createElement(Marquee),R.createElement('div',{style:{height:'300vh'}}))";
 await mount(page,`import Hero from '/src/components/Hero.jsx';import {Marquee} from '/src/components/Extras.jsx';${render(markup)}`,{
  'hooks/useHomeContent.js':"export default function home(){return {loading:false,heroTitle:'ORORA',marqueeWords:['ORORA']}}",
 });
 const hero=page.locator('.hero'),ticker=page.locator('.marquee-track');
 await expect(hero).not.toHaveAttribute('data-offscreen','true');
 await hero.evaluate(el=>window.scrollTo({top:el.getBoundingClientRect().bottom+scrollY-10,behavior:'instant'}));
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 await expect(hero).not.toHaveAttribute('data-offscreen','true');
 await page.locator('.marquee').scrollIntoViewIfNeeded();
 await expect(ticker).toHaveCSS('animation-play-state','running');
 await page.evaluate(()=>window.scrollTo({top:document.body.scrollHeight,behavior:'instant'}));
 await expect(hero).toHaveAttribute('data-offscreen','true');
 await expect(ticker).toHaveCSS('animation-play-state','paused');
 await page.locator('.marquee').scrollIntoViewIfNeeded();
 await expect(ticker).toHaveCSS('animation-play-state','running');
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
 await expect(hero).not.toHaveAttribute('data-offscreen','true');
});

test('first-screen motion starts before visibility callbacks; hero batches pointer geometry',async({page})=>{
 await page.addInitScript(()=>{
  window.IntersectionObserver=class {observe(){} unobserve(){} disconnect(){}};
 });
 await mount(page,`import Hero from '/src/components/Hero.jsx';import {Marquee} from '/src/components/Extras.jsx';${render("R.createElement(R.Fragment,null,R.createElement(Hero),R.createElement(Marquee))")}`,{
  'hooks/useHomeContent.js':"export default function home(){return {loading:false,heroTitle:'ORORA',marqueeWords:['ORORA']}}",
 });
 const hero=page.locator('.hero');
 await expect(hero).toBeVisible();
 await expect(hero).not.toHaveAttribute('data-offscreen','true');
 await expect(page.locator('.marquee-track')).toHaveCSS('animation-play-state','running');
 if(await page.evaluate(()=>matchMedia('(hover:hover)').matches)){
  const counts=await hero.evaluate(async el=>{
   const measure=el.getBoundingClientRect.bind(el);
   let reads=0;
   el.getBoundingClientRect=()=>{reads++;return measure();};
   for(let i=0;i<20;i++)el.dispatchEvent(new MouseEvent('mousemove',{clientX:100+i,clientY:100}));
   const immediate=reads;
   await new Promise(requestAnimationFrame);
   delete el.getBoundingClientRect;
   return [immediate,reads];
  });
  expect(counts).toEqual([0,1]);
 }
});

test('early shop and product photo work before live settings, while checkout waits', async ({page}) => {
 const {publicHomeShell}=await import('../src/lib/home-shell.js');
 const home={shopLinks:{checkoutEnabled:true},heroTitle:'ORORA',heroRotator:['dịu nhẹ'],heroStyles:{rotatorAccent:{color:'#ff80a6'}},
  shopButtonText:'Xem sản phẩm',navStyles:{surfaces:{layout:'pink'}},
  homeSectionOrder:['collection'],collectionTitle:'Sản phẩm',sectionVisibility:{about:false,productneeds:false,footer:false}};
 const products=[{id:'1',name:'Gel',slug:'gel',image:'/gel.svg',price:'349000'}];
 await page.route('**/api/storefront-shell',route=>route.fulfill({json:publicHomeShell(home)}));
 await page.route('**/api/storefront/catalog',route=>route.fulfill({json:{products}}));
 await page.route('**/api/storefront/stock*',route=>route.fulfill({json:{availability:{}}}));
 await page.route('**/gel.svg',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="650" height="650"/>'}));
 await page.route('**/src/lib/live-home-client.js*',route=>route.fulfill({contentType:'application/javascript',body:
  'export function listenHome(next){window.publish=next;return()=>{}};export function listenCategories(next){next([]);return()=>{}}'}));
 await page.goto('/');
 await expect(page.locator('.rotator-box em')).toHaveCSS('color','rgb(172, 54, 95)');
 await page.locator('.hero-btn-primary').click();
 await expect(page.locator('#shop')).toBeInViewport();
 await expect(page.locator('#shop .card-cart-button').first()).toBeDisabled();
 await page.goto('/product/gel');
 const photo=page.locator('.product-detail-main-img').first();
 await expect(photo).toBeVisible();
 await expect(page.locator('.product-mobile-buy-cta, .purchase-cta-buy')).toHaveCount(0);
 await photo.evaluate(node=>window.previousImage=node);
 await page.waitForFunction(()=>typeof window.publish==='function');
 await page.evaluate(value=>window.publish(value),home);
 await expect(page.getByRole('button',{name:'Mua ngay',exact:true}).first()).toBeVisible();
 expect(await photo.evaluate(node=>node===window.previousImage)).toBe(true);
 await fit(page);
});

test('story photo controls keep their tap area and position when the active photo changes', async ({ page }) => {
  await mount(page, `import Slides from '/src/components/ProductSlideshow.jsx';
    import '/src/styles/product.css';
    ${render("R.createElement('div',{style:{height:320,width:260,position:'relative'}},R.createElement(Slides,{images:['/preview/product.svg?one','/preview/product.svg?two','/preview/product.svg?three'],autoPlay:false}))")}`);
  const dots = page.locator('.product-slideshow-dots button');
  const positions = () => dots.evaluateAll(nodes => nodes.map(node => {
    const {x, y, width, height} = node.getBoundingClientRect();
    return {x, y, width, height};
  }));
  await expect(dots).toHaveCount(3);
  const before = await positions();
  for (const box of before) {
    expect(box.width).toBeGreaterThanOrEqual(24);
    expect(box.height).toBeGreaterThanOrEqual(24);
  }
  await dots.nth(1).click({position:{x:4,y:4}});
  await expect(dots.nth(1)).toHaveAttribute('aria-pressed', 'true');
  expect(await positions()).toEqual(before);
});

test('public settings share one request and only an explicit open allows checkout',async({page})=>{
 const products=[{id:'1',name:'Gel',slug:'gel',image:'/preview/product.svg',price:'349000'}];
 let requests=0, sdk=0, enabled=false;
 page.on('request',request=>{if(/firebase-home-client|firebase_firestore/.test(request.url()))sdk++;});
 await page.route('**/api/storefront-shell',r=>r.fulfill({json:{content:{}}}));
 await page.route('**/api/storefront/catalog',r=>r.fulfill({json:{products}}));
 await page.route('**/api/storefront/stock*',r=>r.fulfill({json:{availability:{}}}));
 await page.route('**/api/storefront/settings',r=>{
   requests++;
   return r.fulfill({json:{home:{shopLinks:enabled?{checkoutEnabled:true}:{},sectionVisibility:{footer:false}},categories:{items:[]}}});
 });
 await page.goto('/product/gel');
 await page.waitForFunction(()=>window.__ororaLiveHomeReady);
 await expect(page.locator('.product-detail-info h1')).toHaveText('Gel');
 await expect(page.locator('.purchase-cta-buy,.product-mobile-buy-cta')).toHaveCount(0);
 expect(requests).toBe(1);
 enabled=true;
 await page.reload();
 await expect(page.getByRole('button',{name:'Mua ngay',exact:true}).first()).toBeVisible();
 expect(requests).toBe(2);
 expect(sdk).toBe(0);
});
