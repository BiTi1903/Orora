import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';

test('gift wrap and card message are sent with the order',async({page})=>{
 let body;
 await page.route('**/api/orders',async route=>{const json=route.request().postDataJSON();if(json?.action==='saveCheckoutDraft')return route.fulfill({json:{ok:true}});body=json;return route.fulfill({status:503,json:{message:'Thử nghiệm'}});});
 await mount(page,`import Order from '/src/components/OrderForm.jsx';${render("R.createElement(Order,{product:{id:'1',name:'Sản phẩm kiểm tra',price:'409000'},home:{},onClose:()=>{}})")}`,{'hooks/useAddressOptions.js':"export default function useAddress(){return {provinces:[{code:'01',name:'Hà Nội'}],wards:[{code:'00001',name:'Phường Hoàn Kiếm'}],loadingProvinces:false,loadingWards:false}}"});
 await page.getByLabel('Họ và tên',{exact:true}).fill('Khách kiểm tra');await page.getByLabel('Số điện thoại',{exact:true}).fill('0901234567');await page.getByLabel('Email nhận xác nhận đơn',{exact:true}).fill('qa@example.com');
 await page.getByRole('combobox',{name:'Tỉnh / Thành phố',exact:true}).click();await page.getByRole('option',{name:'Hà Nội',exact:true}).click();await page.getByRole('combobox',{name:'Phường / Xã',exact:true}).click();await page.getByRole('option',{name:'Phường Hoàn Kiếm',exact:true}).click();await page.getByLabel('Số nhà, tên đường',{exact:true}).fill('Địa chỉ thử nghiệm 123');
 await page.getByText('Thêm ghi chú cho đơn hàng').click();
 await page.getByText('🎁 Gói quà & thiệp lời nhắn').click();
 await page.getByLabel('Gói quà giúp tôi').check();
 await page.getByLabel('Lời nhắn trên thiệp (không bắt buộc)').fill('Chúc mừng sinh nhật');
 await fit(page);
 await page.locator('input[name=consent]').check();
 await page.getByRole('button',{name:'Đặt hàng ngay',exact:true}).click();
 await expect.poll(()=>body?.gift).toEqual({wrap:true,message:'Chúc mừng sinh nhật'});
});

test('free shipping bar shows the threshold and celebrates once when reached',async({page})=>{
 await mount(page,`import '/src/styles/shop-cart.css';import '/src/styles/global.css';import Bar from '/src/components/FreeShipProgress.jsx';
 function Fixture(){const [total,setTotal]=R.useState(300000);return R.createElement('div',{style:{padding:20}},R.createElement('button',{onClick:()=>setTotal(450000)},'Thêm hàng'),R.createElement(Bar,{shipping:{freeAbove:400000},total,settings:{freeShipBarColor:'#123456',freeShipPetals:true}}));}
 ${render('R.createElement(Fixture)')}`);
 await expect(page.getByRole('status')).toHaveText('Miễn phí giao hàng cho đơn trên 400.000 đ tại khu vực hỗ trợ');
 const bar=page.getByRole('progressbar');await expect(bar).toHaveAttribute('aria-valuenow','75');
 await page.getByRole('button',{name:'Thêm hàng'}).click();
 await expect(page.getByRole('status')).toHaveText('Tuyệt! Đơn đã đạt mức miễn phí giao hàng 🎉');
 await expect(bar).toHaveAttribute('aria-valuenow','100');
 await expect(bar.locator('span')).toHaveCSS('background-image',/rgb\(18, 52, 86\)/);
 const motion=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 if(!motion)await expect(page.locator('.orora-burst-piece').first()).toBeAttached();
});

test('premium effects follow admin switches on product cards and the order button',async({page})=>{
 await mount(page,`import '/src/styles/global.css';import '/src/styles/product.css';import '/src/styles/collection.css';import '/src/styles/product-detail.css';
 import {applyGlassSurfaces} from '/src/lib/glass-surfaces.js';
 window.apply=s=>applyGlassSurfaces(document.documentElement,s);window.apply({tiltStrength:6,shimmerInterval:4});
 ${render("R.createElement('div',{className:'collection',style:{padding:20}},R.createElement('div',{className:'gallery-item'},R.createElement('div',{className:'gallery-image tilt',style:{width:200,height:240,background:'#e7b2c8'}})),R.createElement('button',{className:'purchase-website',type:'button'},'Mua trên website'))")}`);
 const html=page.locator('html');
 await expect(html).toHaveAttribute('data-premium-sheen','');await expect(html).toHaveAttribute('data-view-transition','');await expect(html).toHaveAttribute('data-cta-shimmer','');
 expect(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--card-tilt-max').trim())).toBe('6deg');
 const cta=page.locator('.purchase-website');
 expect(await cta.evaluate(el=>getComputedStyle(el,'::after').animationName)).toBe('orora-cta-shimmer');
 expect(await cta.evaluate(el=>getComputedStyle(el,'::after').animationDuration)).toBe('4s');
 await page.evaluate(()=>window.apply({sheen:false,viewTransition:false,ctaShimmer:false}));
 await expect(html).not.toHaveAttribute('data-premium-sheen','');await expect(html).not.toHaveAttribute('data-cta-shimmer','');
 expect(await cta.evaluate(el=>getComputedStyle(el,'::after').content)).toBe('none');
});

test('opened popup drops its leftover transform so phone scrolling stays smooth, and still animates closed',async({page})=>{
 await mount(page,`import '/src/styles/global.css';import Modal from '/src/components/ModalDialog.jsx';
 function Fixture(){const [open,setOpen]=R.useState(true),[closing,setClosing]=R.useState(false);return open?R.createElement(Modal,{title:'Thử',onClose:()=>setClosing(true),motionSource:{x:20,y:20,width:40,height:40},motionDuration:200,motionClosing:closing,onMotionClosed:()=>setOpen(false)},R.createElement('div',{style:{height:1600}},'Nội dung')):R.createElement('p',null,'Đã đóng');}
 ${render('R.createElement(Fixture)')}`);
 const dialog=page.getByRole('dialog',{name:'Thử'});await expect(dialog).toBeVisible();
 await expect.poll(()=>dialog.evaluate(el=>el.getAnimations().length)).toBe(0);
 await expect(dialog).toHaveCSS('transform','none');
 await page.keyboard.press('Escape');
 await expect(page.getByText('Đã đóng')).toBeVisible();
});

// Dòng báo miễn phí giao hàng trong giỏ: mặc định Noto Serif 14px, chỉnh kiểu chữ trong Admin và giỏ thật đọc theo.
test('cart free shipping text defaults to Noto Serif 14px and follows the Admin typography',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await mount(page,`import '/src/styles/shop-cart.css';import CartSettings from '/src/admin/builder/CartSettings.jsx';import Bar from '/src/components/FreeShipProgress.jsx';
 function Fixture(){const [navbar,setNavbar]=R.useState({});return R.createElement(R.Fragment,null,R.createElement('aside',null,R.createElement(CartSettings,{navbar,onChange:patch=>setNavbar(value=>({...value,...patch}))})),R.createElement('main',{className:'shop-cart'},R.createElement(Bar,{shipping:{freeAbove:400000},total:450000,settings:navbar.navStyles?.cart||{}})));}
 ${render('R.createElement(Fixture)')}`,{
  'hooks/useProducts.js':'export default function products(){return {products:[],loading:false}}',
 });
 const text=page.locator('main .cart-free-ship p');
 await expect(text).toHaveText('Tuyệt! Đơn đã đạt mức miễn phí giao hàng 🎉');
 await expect(text).toHaveCSS('font-size','14px');
 expect(await text.evaluate(el=>getComputedStyle(el).fontFamily)).toContain('Noto Serif');
 const typo=page.locator('.builder-setting-group',{has:page.getByText('Kiểu chữ dòng báo miễn phí giao hàng',{exact:true})}).last();
 await expect(typo.getByLabel('Font',{exact:true})).toHaveValue('Noto Serif');
 await typo.getByLabel('Cỡ chữ máy tính',{exact:true}).fill('16');
 await expect(text).toHaveCSS('font-size','16px');
 await expect(page.locator('aside [data-admin-preview].cart-free-ship p')).toHaveCSS('font-size','16px');
 expect(errors).toEqual([]);
});
