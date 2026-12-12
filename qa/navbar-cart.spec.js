import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';
test('desktop cart belongs to navbar',async({page})=>{
 await mount(page,`import Navbar from '/src/components/Navbar.jsx';import Cart from '/src/components/ShopCart.jsx';${render("R.createElement(R.Fragment,null,R.createElement('main',{style:{height:2500}},R.createElement(Navbar)),R.createElement(Cart))")}`,{'hooks/useHomeContent.js':`export default function home(){return {loading:false,navLogo:'ORORA',navLinks:[{label:'Về Chúng Tôi',href:'/#about'},{label:'Sản phẩm',href:'/#shop'},{label:'Liên Hệ',href:'/#contact'}]}}`,'hooks/useProducts.js':'export default function products(){return {products:[],loading:false}}','hooks/useCategories.js':'export default function categories(){return {categories:[]}}'});
 const cart=page.locator('.navbar .desktop-cart');
 if(page.viewportSize().width>768){await expect(cart).toBeVisible();await expect(cart).toHaveCSS('position','static');const a=await cart.boundingBox(),b=await page.locator('.navbar').boundingBox();expect(a.y).toBeGreaterThanOrEqual(b.y);expect(a.y+a.height).toBeLessThanOrEqual(b.y+b.height);await cart.click();await expect(page.getByRole('dialog',{name:'Giỏ hàng',exact:true})).toBeVisible();await page.keyboard.press('Escape');}else{
  // Phone: round icon in the top navbar while the bottom navigation is off.
  await expect(cart).toBeVisible();const box=await cart.boundingBox();expect(Math.round(box.width)).toBe(Math.round(box.height));expect(box.x+box.width).toBeLessThanOrEqual(page.viewportSize().width);
  await expect(cart.locator('svg')).toBeVisible();await expect(cart.locator('> span:not(.orora-button-icon)')).toBeHidden();
  await cart.click();await expect(page.getByRole('dialog',{name:'Giỏ hàng',exact:true})).toBeVisible();await page.keyboard.press('Escape');
  await page.evaluate(()=>document.documentElement.classList.add('has-mobile-shop-nav'));await expect(cart).toBeHidden();await page.evaluate(()=>document.documentElement.classList.remove('has-mobile-shop-nav'));
 }
 await page.evaluate(()=>scrollTo(0,500));await expect(page.locator('.back-to-top')).toHaveCount(0);await fit(page);if(page.viewportSize().width>768){await page.setViewportSize({width:900,height:1000});await fit(page);}
});

test('public navbar restores Japanese and switches languages in place',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('orora_locale','ja'));
 await mount(page,`import Navbar from '/src/components/Navbar.jsx';import Cart from '/src/components/ShopCart.jsx';${render("R.createElement(R.Fragment,null,R.createElement('main',{style:{height:1200}},R.createElement(Navbar)),R.createElement(Cart))")}`,{'hooks/useHomeContent.js':`export default function home(){return {loading:false,navLogo:'ORORA',navLinks:[{label:'Về Chúng Tôi',href:'/#about'},{label:'Sản phẩm',href:'/#shop'},{label:'Liên Hệ',href:'/#contact'}]}}`,'hooks/useProducts.js':'export default function products(){return {products:[],loading:false}}','hooks/useCategories.js':'export default function categories(){return {categories:[]}}'});
 const mobile = page.viewportSize().width <= 768;
 if (mobile) await page.locator('.navbar .menu').click();
 const area = page.locator(mobile ? '.mobile-drawer' : '.navbar');
 const jp = area.getByRole('button',{name:'日本語',exact:true});
 await expect(jp).toHaveText('JP');
 await expect(jp).toHaveAttribute('aria-pressed','true');
 const url = page.url();
 for (const [name,code] of [['English','en'],['Tiếng Việt','vi'],['日本語','ja']]) {
  await area.getByRole('button',{name,exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('lang',code);
  expect(await page.evaluate(()=>localStorage.getItem('orora_locale'))).toBe(code);
  expect(page.url()).toBe(url);
 }
});

test('shared language paths survive switching, browser history and reload', async ({ page }) => {
 await page.addInitScript(() => localStorage.setItem('orora_locale', 'vi'));
 await page.route('**/src/hooks/useHomeContent.js*', route => route.fulfill({
  contentType:'application/javascript', body:'export default function useHomeContent(){return {loading:false, navLogo:"ORORA"}}'
 }));
 await page.goto('/en/chinh-sach?from=share#bao-mat');
 const mobile = page.viewportSize().width <= 768;
 const nav = page.locator(mobile ? '.mobile-drawer' : '.navbar');
 if (mobile) await page.locator('.navbar .menu').click();
 await expect(nav.getByRole('button',{name:'English',exact:true})).toHaveAttribute('aria-pressed','true');
 await nav.getByRole('button',{name:'日本語',exact:true}).click();
 await expect(page).toHaveURL(/\/jp\/chinh-sach\/bao-mat\?from=share$/);
 await expect(nav.locator('a[href^="/jp"]').first()).toHaveCount(1);
 await page.reload();
 await expect(page.locator('html')).toHaveAttribute('lang','ja');
 await page.goBack();
 await expect(page).toHaveURL(/\/en\/chinh-sach\/bao-mat\?from=share$/);
 await expect(page.locator('html')).toHaveAttribute('lang','en');
 await page.goForward();
 await expect(page.locator('html')).toHaveAttribute('lang','ja');
 if (mobile && !await page.locator('.mobile-drawer.is-open').count()) await page.locator('.navbar .menu').click();
 await nav.getByRole('button',{name:'Tiếng Việt',exact:true}).click();
 await expect(page).toHaveURL(/\/chinh-sach\/bao-mat\?from=share$/);
});
