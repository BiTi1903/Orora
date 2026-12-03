import {test,expect} from '@playwright/test';
import {mount,render} from './fixtures';
const errors=new WeakMap();
test.beforeEach(({page})=>{const list=[];errors.set(page,list);page.on('pageerror',error=>list.push(error.message));});
test.afterEach(({page})=>expect(errors.get(page)).toEqual([]));

test('builder keeps saved navigation settings and saves only the edited leaf',async({page})=>{
 await mount(page,`import Builder from '/src/admin/builder/VisualBuilder.jsx';${render("R.createElement('main',{className:'admin-main'},R.createElement(Builder))")}`,{
  'hooks/useHomeContent.js':'export default function home(){return {loading:false}}',
  'hooks/useProducts.js':'export default function products(){return {products:[],loading:false}}',
  'hooks/useCategories.js':'export default function categories(){return {categories:[]}}',
  'lib/api.js':`export const getProduct=async()=>null;export const getHomeContent=async()=>({navLogo:'ORORA',navStyles:{mobile:{enabled:false},cart:{enabled:false},drawer:{widthPercent:45},surfaces:{chatPanelWidth:310,frames:false,rimOpacity:.65}}});export const saveHomeContent=async value=>{window.__saved=value};`,
 });
 await page.locator('.builder-sections').getByRole('button',{name:/Navbar/}).click();
 await page.getByRole('tab',{name:'Thiết lập mục',exact:true}).click();
 await page.locator('.inspector-group > summary').filter({hasText:'Thanh điều hướng dưới — mobile'}).click();

 await page.getByText('Màu nút, hiệu ứng, cánh hoa và icon nút',{exact:true}).click();
 await page.locator('.inspector-group > summary').filter({hasText:'Menu bên — mobile'}).click();
 await expect(page.getByLabel('Hiện điều hướng trên điện thoại')).not.toBeChecked();
 await expect(page.frameLocator('iframe').getByRole('button',{name:'Giỏ hàng',exact:true})).toHaveCount(0);
 await expect(page.getByLabel('Chiều rộng khung chat AI (px)',{exact:true})).toHaveValue('310');
 await expect(page.getByLabel('Chiều rộng menu (% màn hình)',{exact:true})).toHaveValue('45');
 await page.getByLabel('Chiều rộng khung chat AI (px)',{exact:true}).fill('320');
 await page.getByText('Bố cục cửa hàng',{exact:true}).click();
 const layout=page.getByLabel('Bố cục hiển thị');
 await expect(layout).toHaveValue('classic');
 await expect(page.frameLocator('iframe').locator('html')).toHaveAttribute('data-orora-layout','classic');
 await layout.selectOption('pink');
 await expect(page.frameLocator('iframe').locator('html')).toHaveAttribute('data-orora-layout','pink');
 await page.getByLabel('Bo góc nút (px)',{exact:true}).fill('19');
 await expect(page.frameLocator('iframe').locator('html')).toHaveCSS('--shop-button-radius','19px');
 await page.getByRole('button',{name:'💾 Lưu tất cả',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.__saved)).toEqual({navStyles:{surfaces:{chatPanelWidth:320,buttonRadius:19,layout:"pink"}}});
});

test('mobile iframe previews use their own viewport and the same glass configuration',async({page})=>{
 await mount(page,`import Frame from '/src/admin/builder/PreviewFrame.jsx';import Collection from '/src/components/Collection.jsx';function Fixture(){const [glass,setGlass]=R.useState(true);return R.createElement(R.Fragment,null,R.createElement('button',{onClick:()=>setGlass(false)},'Tắt kính preview'),R.createElement(Frame,{device:'mobile',surfaces:{layout:"pink",buttons:glass,rims:glass,opacity:85}},R.createElement('a',{className:'hero-btn hero-btn-primary'},'Khám phá'),R.createElement(Collection,{preview:true,previewData:{collectionTitle:'Sản phẩm'},sampleProducts:[1,2,3].map(i=>({id:String(i),name:'Sản phẩm '+i,price:'100000'}))})))};${render('R.createElement(Fixture)')}`,{
  'hooks/useHomeContent.js':'export default function home(){return {loading:false}}',
  'hooks/useProducts.js':'export default function products(){return {products:[],loading:false}}',
  'hooks/useCategories.js':'export default function categories(){return {categories:[]}}',
 });
 const frame=page.frameLocator('iframe');
 await expect(frame.locator('html')).toHaveAttribute('data-glass-buttons','');
 await expect(frame.locator('.hero-btn')).toHaveCSS('background-image','none');
 await expect(frame.locator('.hero-btn')).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
 await expect(frame.locator('.hero-btn')).toHaveCSS('color','rgb(172, 53, 101)');
 await expect(frame.locator('.hero-btn')).toHaveCSS('border-top-color','rgba(0, 0, 0, 0)');
 await expect(frame.locator('.gallery-slide:not([inert])')).toHaveCount(1);
 expect(await page.locator('html').getAttribute('data-glass-buttons')).toBeNull();
 await page.getByRole('button',{name:'Tắt kính preview'}).click();
 await expect(frame.locator('html')).not.toHaveAttribute('data-glass-buttons','');
 await expect(frame.locator('html')).not.toHaveAttribute('data-glass-rims','');
 if(page.viewportSize().width===1440)await page.screenshot({path:'/tmp/orora-builder-mobile-audit.png',fullPage:true});
});

test('lookup guidance typography respects admin settings',async({page})=>{
 await mount(page,`import Search from '/src/components/OrderTrackingSearch.jsx';import {trackingCopy} from '/src/lib/order-tracking-copy.js';import '/src/styles/product-detail.css';${render("R.createElement(Search,{copy:trackingCopy(),styles:{text:{modeBody:{fontSize:19,lineHeight:1.8,color:'#123456'}}},mode:'phone',code:'',phone:'',preview:true,onMode:()=>{},onCode:()=>{},onPhone:()=>{}})")}`);
 await expect(page.locator('.order-tracking-mode-hint')).toHaveCSS('font-size','19px');
 await expect(page.locator('.order-tracking-mode-hint')).toHaveCSS('color','rgb(18, 52, 86)');
});

test('classic opens by default and pink switches hero order and phone card count together', async ({page})=>{
 await mount(page,`import Frame from '/src/admin/builder/PreviewFrame.jsx';import Hero from '/src/components/Hero.jsx';import Collection from '/src/components/Collection.jsx';
 function Fixture(){const [surfaces,set]=R.useState({});return R.createElement(R.Fragment,null,R.createElement('button',{onClick:()=>set({layout:'pink'})},'Đổi bố cục'),R.createElement(Frame,{device:'mobile',surfaces},R.createElement(Hero),R.createElement(Collection)))};
 ${render('R.createElement(Fixture)')}`,{
 'hooks/useHomeContent.js':'export default function home(){return {loading:false,heroScrollText:"SCROLL",heroButtonText:"Discover",shopButtonText:"Products"}}',
 'hooks/useCategories.js':'export default function categories(){return {categories:[]}}',
 'hooks/useProducts.js':'export default function products(){return {products:[1,2,3].map(id=>({id:String(id),name:"SP "+id})),loading:false}}',
 });
 const frame=page.frameLocator('iframe'), action=frame.locator('.hero-actions a').first(), cards=frame.locator('.gallery-slide:not([inert])');
 await expect(action).toHaveAttribute('href','#about');
 await expect(action).toContainText('Discover');await expect(cards).toHaveCount(2);
 const collection=frame.locator('.collection');
 const originalGradient=await collection.evaluate(el=>getComputedStyle(el).backgroundImage);
 await expect(frame.locator('.gallery-fixed-links')).toHaveCount(0);
 await page.getByRole('button',{name:'Đổi bố cục'}).click();
 await expect(action).toHaveAttribute('href','#shop');await expect(action).toContainText('Xem sản phẩm');
 await expect(cards).toHaveCount(1);await expect(action).toHaveCSS('color','rgb(58, 21, 38)');await expect(action).toHaveClass(/is-filled/);await expect(page.frameLocator('iframe').locator('.hero-actions a').nth(1)).toHaveCSS('color','rgb(146, 54, 85)');
 await expect(collection).toHaveCSS('background-image',originalGradient);
 await expect(action.locator('[data-button-icon]')).toHaveCount(0);
 const positions=await frame.locator('.hero').evaluate(hero=>{
   const rect=selector=>hero.querySelector(selector).getBoundingClientRect();
   const links=rect('.hero-actions'), scroll=rect('.scroll'), section=hero.getBoundingClientRect();
   return {gap:scroll.top-links.bottom,bottom:section.bottom-scroll.bottom,
     centered:Math.abs(links.left+links.width/2-section.left-section.width/2)};
 });
 expect(positions.gap).toBeCloseTo(12,0);
 expect(positions.bottom).toBeCloseTo(16,0);
 expect(positions.centered).toBeLessThan(1);
 const buttons=frame.locator('.hero-actions a');
 const [primary,secondary]=await Promise.all([buttons.first().boundingBox(),buttons.last().boundingBox()]);
 expect(primary.y).toBeCloseTo(secondary.y,0);
 expect(primary.x+primary.width).toBeLessThanOrEqual(secondary.x);
 await expect(buttons.last()).toContainText('Discover');
 // Nút chính tô màu (chữ trắng), nút phụ nền kính: chỉ cần cùng kiểu chữ.
 for(const property of ['font-family','font-size','font-weight']){
   const value=await action.evaluate((el,key)=>getComputedStyle(el).getPropertyValue(key),property);
   await expect(buttons.last()).toHaveCSS(property,value);
 }
 const cart=frame.locator('.carousel-slot-actions button').first();
 const node=await cart.elementHandle();
 await page.evaluate(()=>window.addEventListener('orora-cart-add',e=>window.__added=e.detail.id));
 await frame.getByRole('button',{name:'Sản phẩm sau'}).click();
 await expect(cart).toHaveAccessibleName(/SP 2/);
 expect(await cart.evaluate((el,original)=>el===original,node)).toBe(true);
 await cart.click();
 await expect.poll(()=>page.evaluate(()=>window.__added)).toBe('2');

});

test('desktop hero sits above scroll and navbar dropdowns retain keyboard navigation',async({page})=>{
 test.skip(page.viewportSize().width<1024,'Desktop navigation');
 await mount(page,`import Navbar from '/src/components/Navbar.jsx';import Hero from '/src/components/Hero.jsx';
 import {applyGlassSurfaces} from '/src/lib/glass-surfaces.js';applyGlassSurfaces(document.documentElement,{layout:'pink'});
 ${render("R.createElement('main',null,R.createElement(Navbar),R.createElement('div',{className:'home-first-screen'},R.createElement(Hero)))")}`,{
  'hooks/useHomeContent.js':'export default function home(){return {loading:false,heroScrollText:"SCROLL",navLinks:[{label:"Products",href:"/#shop"},{label:"Contact",href:"/#contact"}],shopLinks:{facebookUrl:"https://www.facebook.com/orora"}}}',
  'hooks/useCategories.js':'export default function cats(){return {categories:[]}}',
  'hooks/useProducts.js':'export default function products(){return {products:[],loading:false}}',
 });
 const actions=await page.locator('.hero-actions').boundingBox(),scroll=await page.locator('.hero .scroll').boundingBox();
 expect(scroll.y-actions.y-actions.height).toBeCloseTo(16,0);
 expect(actions.y).toBeGreaterThan(page.viewportSize().height*.7);
 for(const toggle of await page.locator('.nav-dropdown-toggle').all()){
   await expect(toggle).toHaveCSS('box-shadow','none');
   await toggle.focus();await page.keyboard.press('Enter');
   await expect(toggle).toHaveAttribute('aria-expanded','true');
   await page.keyboard.press('Tab');
   await expect(page.locator('.nav-dropdown-panel a:focus')).toHaveCount(1);
   await page.keyboard.press('Escape');await expect(toggle).toBeFocused();
 }
});

test('pink hero anchors the ticker at the first viewport edge',async({page})=>{
 await mount(page,`import Hero from '/src/components/Hero.jsx';document.documentElement.dataset.ororaLayout='pink';
 ${render("R.createElement('main',{className:'home-first-screen'},R.createElement(Hero),R.createElement('div',{className:'marquee'},'ORORA'))")}`,{
 'hooks/useHomeContent.js':'export default function home(){return {loading:false,heroTitle:"ORORA",heroScrollText:"Scroll"}}',
 });
 const ticker=await page.locator('.marquee').boundingBox();
 expect(ticker.y+ticker.height).toBeCloseTo(page.viewportSize().height,0);
 const copy=await page.locator('.hero-copy').boundingBox(), actions=await page.locator('.hero-actions').boundingBox();
 expect(copy.y+copy.height).toBeLessThanOrEqual(actions.y+1);
});
