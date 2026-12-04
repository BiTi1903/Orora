import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';

test('page transitions run only when the page changes and the admin switch is on',async({page})=>{
 await mount(page,`import '/src/styles/page-motion.css';
 import {applyGlassSurfaces} from '/src/lib/glass-surfaces.js';
 import StorefrontRouter from '/src/components/StorefrontRouter.jsx';
 import {Routes,Route,Link} from '/qa/runtime.js';
 window.apply=s=>applyGlassSurfaces(document.documentElement,s);window.apply({pageTransitionStyle:'slide',pageTransitionDuration:200});
 window.__transitions=0;const original=document.startViewTransition?.bind(document);
 if(original)document.startViewTransition=cb=>{window.__transitions++;window.__style=document.documentElement.getAttribute('data-page-transitioning');return original(cb);};
 const Page=({name})=>R.createElement('main',null,R.createElement('h1',null,name),R.createElement(Link,{to:'/qa-ui/b'},'Trang B'),R.createElement(Link,{to:'/qa-ui#top'},'Neo'),R.createElement(Link,{to:'/qa-ui'},'Trang A'));
 D.createRoot(document.getElementById('root')).render(R.createElement(StorefrontRouter,null,R.createElement(Routes,null,R.createElement(Route,{path:'/qa-ui',element:R.createElement(Page,{name:'A'})}),R.createElement(Route,{path:'/qa-ui/b',element:R.createElement(Page,{name:'B'})}))));`);
 const html=page.locator('html');
 await expect(html).toHaveAttribute('data-page-transition','');await expect(html).toHaveAttribute('data-page-transition-style','slide');
 expect(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--page-transition-duration').trim())).toBe('200ms');
 const supported=await page.evaluate(()=>typeof document.startViewTransition==='function');
 await page.getByRole('link',{name:'Trang B'}).click();await expect(page.getByRole('heading')).toHaveText('B');
 if(supported){await expect.poll(()=>page.evaluate(()=>window.__transitions)).toBe(1);expect(await page.evaluate(()=>window.__style)).toBe('forward');}
 await expect(html).not.toHaveAttribute('data-page-transitioning',/.*/);
 // Chỉ đổi neo (#) trên cùng trang: không chạy hiệu ứng.
 await page.getByRole('link',{name:'Trang A'}).click();await expect(page.getByRole('heading')).toHaveText('A');
 const afterA=await page.evaluate(()=>window.__transitions);
 await page.getByRole('link',{name:'Neo'}).click();await page.waitForTimeout(100);
 expect(await page.evaluate(()=>window.__transitions)).toBe(afterA);
 // Admin tắt: chuyển trang bình thường.
 await page.evaluate(()=>window.apply({pageTransition:false}));await expect(html).not.toHaveAttribute('data-page-transition','');
 await page.getByRole('link',{name:'Trang B'}).click();await expect(page.getByRole('heading')).toHaveText('B');
 expect(await page.evaluate(()=>window.__transitions)).toBe(afterA);
});

test('reduced motion turns page transitions off',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await mount(page,`import {applyGlassSurfaces} from '/src/lib/glass-surfaces.js';
 import StorefrontRouter from '/src/components/StorefrontRouter.jsx';
 import {Routes,Route,Link} from '/qa/runtime.js';
 applyGlassSurfaces(document.documentElement,{});window.__transitions=0;const original=document.startViewTransition?.bind(document);
 if(original)document.startViewTransition=cb=>{window.__transitions++;return original(cb);};
 const Page=({name})=>R.createElement('main',null,R.createElement('h1',null,name),R.createElement(Link,{to:'/qa-ui/b'},'Trang B'));
 D.createRoot(document.getElementById('root')).render(R.createElement(StorefrontRouter,null,R.createElement(Routes,null,R.createElement(Route,{path:'/qa-ui',element:R.createElement(Page,{name:'A'})}),R.createElement(Route,{path:'/qa-ui/b',element:R.createElement(Page,{name:'B'})}))));`);
 await page.getByRole('link',{name:'Trang B'}).click();await expect(page.getByRole('heading')).toHaveText('B');
 expect(await page.evaluate(()=>window.__transitions)).toBe(0);
});

test('top progress bar appears only for slow loads and leaves when loading ends',async({page})=>{
 await mount(page,`import TopProgress from '/src/components/TopProgress.jsx';import {startProgress} from '/src/lib/top-progress.js';
 window.startProgress=startProgress;
 D.createRoot(document.getElementById('root')).render(R.createElement(TopProgress,{enabled:true}));`);
 const bar=page.locator('[data-top-progress-bar]');
 // Tải nhanh (< 120ms): không nháy thanh.
 await page.evaluate(()=>new Promise(resolve=>{const done=window.startProgress();setTimeout(()=>{done();resolve();},40);}));
 await page.waitForTimeout(200);await expect(bar).toHaveCount(0);
 await page.evaluate(()=>{window.done=window.startProgress();});
 await expect(bar).toBeVisible();const box=await bar.boundingBox();expect(box.y).toBe(0);expect(box.height).toBe(3);
 await page.evaluate(()=>window.done());await expect(bar).toHaveCount(0);
});

test('product list skeleton mirrors the card layout and follows admin colors',async({page})=>{
 await mount(page,`import '/src/styles/storefront-polish.css';import {applyGlassSurfaces} from '/src/lib/glass-surfaces.js';import ProductSkeleton from '/src/components/ProductSkeleton.jsx';
 window.apply=s=>applyGlassSurfaces(document.documentElement,s);window.apply({skeletonBase:'#123456',skeletonSpeed:2});
 ${render("R.createElement('div',{style:{width:'min(1100px,calc(100vw - 32px))',margin:'0 auto'}},R.createElement(ProductSkeleton,{count:3}))")}`);
 const skeleton=page.getByRole('status',{name:'Đang tải sản phẩm'});await expect(skeleton).toBeVisible();
 const cards=skeleton.locator('.product-skeleton-card');await expect(cards).toHaveCount(3);
 const visible=await cards.evaluateAll(list=>list.filter(el=>getComputedStyle(el).display!=='none').length);
 expect(visible).toBe(page.viewportSize().width>1000?3:2);
 const image=cards.first().locator('.product-skeleton-image');
 expect(await image.evaluate(el=>getComputedStyle(el).animationDuration)).toBe('2s');
 expect(await image.evaluate(el=>getComputedStyle(el).backgroundImage)).toContain('rgb(18, 52, 86)');
 await page.evaluate(()=>window.apply({skeletonShimmer:false}));
 expect(await image.evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
 await fit(page);
});

test('cursor label and magnetic buttons work with a mouse on desktop only',async({page})=>{
 await mount(page,`import PointerEffects from '/src/components/PointerEffects.jsx';
 ${render("R.createElement(R.Fragment,null,R.createElement('div',{'data-cursor-label':'',style:{width:220,height:220,margin:40,background:'#e7b2c8'}},'Ảnh'),R.createElement('button',{className:'hero-btn',type:'button',style:{margin:40,padding:'14px 28px'}},'Mua ngay'),R.createElement(PointerEffects,{settings:{cursorLabelText:'Khám phá',cursorLabelSize:90,cursorLabelBackground:'#123456',magneticStrength:10}}))")}`);
 const label=page.locator('[data-cursor-label-bubble]');
 await expect(label).toHaveText('Khám phá');
 const desktop=await page.evaluate(()=>matchMedia('(hover: hover) and (pointer: fine) and (min-width: 769px)').matches);
 const image=page.locator('[data-cursor-label]').first(),button=page.getByRole('button',{name:'Mua ngay'});
 const box=await image.boundingBox();
 await page.mouse.move(box.x+20,box.y+20);await page.mouse.move(box.x+110,box.y+110,{steps:4});
 if(!desktop){
  await expect(label).not.toHaveClass(/is-visible/);await expect(page.locator('html')).not.toHaveAttribute('data-cursor-label-active','');
  return;
 }
 await expect(label).toHaveClass(/is-visible/);await expect(page.locator('html')).toHaveAttribute('data-cursor-label-active','');
 expect(await label.evaluate(el=>getComputedStyle(el).width)).toBe('90px');
 expect(await label.locator('span').evaluate(el=>getComputedStyle(el).backgroundColor)).toBe('rgb(18, 52, 86)');
 const buttonBox=await button.boundingBox();
 await page.mouse.move(buttonBox.x+buttonBox.width-4,buttonBox.y+buttonBox.height/2,{steps:3});
 await expect(label).not.toHaveClass(/is-visible/);
 await expect.poll(()=>button.evaluate(el=>parseFloat(el.style.translate)||0)).toBeGreaterThan(3);
 await page.mouse.move(5,5);
 await expect.poll(()=>button.evaluate(el=>el.style.translate)).toBe('');
});

test('motion settings are previewed and saved from Admin',async({page})=>{
 await mount(page,`import Settings from '/src/admin/builder/MotionSettings.jsx';function Fixture(){const [value,setValue]=R.useState({futureSetting:'keep'});window.__surfaces=value;return R.createElement('main',{className:'admin-main'},R.createElement(Settings,{value,onChange:patch=>setValue(old=>({...old,...patch}))}))};${render('R.createElement(Fixture)')}`);
 await page.getByRole('combobox',{name:'Kiểu chuyển trang'}).selectOption('fade');
 await page.getByLabel('Thời gian chuyển trang (ms)',{exact:true}).fill('450');
 await page.getByLabel('Màu thanh tải',{exact:true}).fill('#123456');
 await page.getByRole('button',{name:'Xem thử chuyển trang'}).click();
 const stage=page.getByLabel('Xem trước chuyển trang',{exact:true});
 await expect(stage.locator('.builder-motion-page')).toHaveClass(/is-fade/);await expect(stage.locator('.builder-motion-page strong')).toHaveText('Chi tiết sản phẩm');
 await page.getByLabel('Ánh sáng chạy qua khung chờ',{exact:true}).uncheck();
 await expect(page.getByLabel('Xem trước khung chờ',{exact:true})).toHaveClass(/is-static/);
 await page.getByLabel('Màu nền khung chờ',{exact:true}).fill('#abcdef');
 await page.getByLabel('Chữ trên con trỏ',{exact:true}).fill('Ngắm');
 await page.getByLabel('Độ hút tối đa (px)',{exact:true}).fill('12');
 await expect(page.getByLabel('Xem trước con trỏ và nút hút theo chuột',{exact:true}).locator('.cursor-label')).toHaveText('Ngắm');
 await page.getByLabel('Thanh tải mảnh trên đầu trang',{exact:true}).uncheck();
 await expect(page.getByLabel('Màu thanh tải',{exact:true})).toHaveCount(0);
 const saved=await page.evaluate(()=>window.__surfaces);
 expect(saved).toMatchObject({futureSetting:'keep',pageTransitionStyle:'fade',pageTransitionDuration:450,topProgressColor:'#123456',topProgress:false,skeletonShimmer:false,skeletonBase:'#abcdef',cursorLabelText:'Ngắm',magneticStrength:12});
 await fit(page);
});
