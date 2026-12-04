import {test,expect} from '@playwright/test';
const pageErrors=new WeakMap();
test.beforeEach(({page})=>{const errors=[];pageErrors.set(page,errors);page.on('pageerror',error=>errors.push(error.message));});
test.afterEach(({page})=>expect(pageErrors.get(page)).toEqual([]));
import {mount,render,fit} from './fixtures';
test('checkout waits for durable acknowledgment, prevents duplicate submits and keeps fields after a failed request',async({page})=>{
 let release,calls=0;
 await page.route('**/api/orders',async route=>{if(route.request().postDataJSON()?.action==='saveCheckoutDraft')return route.fulfill({json:{ok:true}});calls++;await new Promise(resolve=>release=resolve);await route.fulfill(calls===1?{status:503,json:{message:'Máy chủ thử nghiệm tạm bận'}}:{json:{code:'OW_TESTC',shippingFee:null,totalAmount:null,paymentMethod:'cod',message:'Đã nhận đơn thử nghiệm'}});});
 await mount(page,`import Order from '/src/components/OrderForm.jsx';${render("R.createElement(Order,{product:{id:'1',name:'Sản phẩm kiểm tra',price:'409000'},home:{},onClose:()=>{}})")}`,{'hooks/useAddressOptions.js':"export default function useAddress(){return {provinces:[{code:'01',name:'Hà Nội'}],wards:[{code:'00001',name:'Phường Hoàn Kiếm'}],loadingProvinces:false,loadingWards:false}}"});
 await page.locator('dialog').evaluate(el=>el.dataset.checkoutInstance='initial');
 await page.getByLabel('Họ và tên',{exact:true}).fill('Khách kiểm tra');await page.getByLabel('Số điện thoại',{exact:true}).fill('0901234567');await page.getByLabel('Email nhận xác nhận đơn',{exact:true}).fill('qa@example.com');
 const province=page.getByRole('combobox',{name:'Tỉnh / Thành phố',exact:true});
 await province.focus();
 await province.press('Escape');
 await province.press('Enter');
 await expect(page.getByRole('alert')).toHaveText('Chọn tỉnh/thành và phường/xã để tiếp tục.');
 await page.getByRole('combobox',{name:'Tỉnh / Thành phố',exact:true}).click();await page.getByRole('option',{name:'Hà Nội',exact:true}).click();await page.getByRole('combobox',{name:'Phường / Xã',exact:true}).click();await page.getByRole('option',{name:'Phường Hoàn Kiếm',exact:true}).click();await page.getByLabel('Số nhà, tên đường',{exact:true}).fill('Địa chỉ thử nghiệm');await page.locator('input[name=consent]').check();
 await page.getByRole('button',{name:'Đặt hàng ngay',exact:true}).click();const busy=page.locator('.website-order-submit');await expect(busy).toHaveAttribute('aria-busy','true');await expect(busy).toBeDisabled();await expect(page.getByRole('dialog',{name:'Đã nhận đơn hàng',exact:true})).toHaveCount(0);
 await page.locator('.website-order').evaluate(form=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));await expect.poll(()=>calls).toBe(1);release();await expect(page.getByRole('alert')).toHaveText('Máy chủ thử nghiệm tạm bận');await expect(busy).toBeEnabled();await expect(page.locator('input[name=name]')).toHaveValue('Khách kiểm tra');await page.getByRole('button',{name:'Đặt hàng ngay',exact:true}).click();await expect.poll(()=>calls).toBe(2);await expect(page.getByRole('dialog',{name:'Đã nhận đơn hàng',exact:true})).toHaveCount(0);release();await expect(page.getByRole('dialog',{name:'Đã nhận đơn hàng',exact:true})).toBeVisible();await expect(page.getByRole('dialog')).toHaveAttribute('data-checkout-instance','initial');await expect(page.getByRole('dialog')).not.toContainText('NaN');await expect(page.getByRole('dialog')).toContainText('ORORA sẽ báo giá khi xác nhận');await fit(page);
});
test('phone-only lookup groups compact results and opens accessible detail',async({page})=>{
 let request;
 await page.route('**/api/order-tracking',route=>{request=route.request().postDataJSON();return route.fulfill({json:{orders:Array.from({length:7},(_,i)=>({code:`OW_${1000+i}C`,status:i<6?'new':'completed',createdAt:1794193200000,productName:'Sản phẩm kiểm tra',quantity:1,totalAmount:409000,paymentMethod:'cod',paymentStatus:'unpaid'})),nextCursor:null}});});
 await mount(page,`import Tracking from '/src/components/OrderTracking.jsx';${render('R.createElement(Tracking)')}`,{'hooks/useHomeContent.js':'export default function useHome(){return {loading:false}}'});
 await expect(page.locator('.order-tracking-guide')).not.toHaveAttribute('open','');
 await page.getByLabel('Số điện thoại đặt hàng',{exact:true}).fill('0901234567');await page.getByRole('button',{name:'Tra cứu',exact:true}).click();await expect(page.locator('.order-tracking-summary')).toHaveCount(5);expect(request.phone).toBe('0901234567');expect(request.code).toBe('');
 await expect(page.locator('.order-tracking-payment').first()).toContainText('Chưa thanh toán');
 if(page.viewportSize().width===390)await page.screenshot({path:'/tmp/orora-compact-tracking.png',fullPage:true});
 await page.getByRole('button',{name:'Trang sau',exact:true}).click();await expect(page.locator('.order-tracking-summary')).toHaveCount(2);await page.getByRole('button',{name:'Xem chi tiết đơn OW_1005C',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);await fit(page);
});
test('unsaved warning persists through failed save and clears only after acknowledged success',async({page})=>{
 await mount(page,`import Builder from '/src/admin/builder/VisualBuilder.jsx';${render("R.createElement('main',{className:'admin-main'},R.createElement(Builder))")}`,{'hooks/useHomeContent.js':'export default function home(){return {loading:false}}','hooks/useProducts.js':'export default function products(){return {products:[],loading:false}}','hooks/useCategories.js':'export default function categories(){return {categories:[]}}','lib/api.js':'export const getProduct=async()=>null;export const getHomeContent=async()=>({navLogo:"Ban đầu"});export const saveHomeContent=()=>new Promise((resolve,reject)=>{window.resolveSave=resolve;window.rejectSave=()=>reject(Error("Lỗi lưu"));});'});
 await page.locator('.builder-sections').getByRole('button',{name:/Navbar/}).click();
 const dirty=()=>page.evaluate(()=>{const event=new Event('beforeunload',{cancelable:true});window.dispatchEvent(event);return event.defaultPrevented;});
 const input=page.getByLabel('Chữ logo',{exact:true}),save=page.getByRole('button',{name:'💾 Lưu tất cả',exact:true});
 await expect(input).toHaveValue('Ban đầu');expect(await dirty()).toBe(false);await input.fill('Chưa lưu');expect(await dirty()).toBe(true);await save.click();await page.waitForFunction(()=>window.rejectSave);await page.evaluate(()=>window.rejectSave());await expect(page.getByText('Lỗi lưu',{exact:true})).toBeVisible();expect(await dirty()).toBe(true);await save.click();await page.waitForFunction(()=>window.resolveSave);await page.evaluate(()=>window.resolveSave());await expect(page.getByRole('status')).toHaveText('Các thay đổi đã được lưu');expect(await dirty()).toBe(false);await fit(page);
});
test('navigation and product links remain usable at each viewport',async({page})=>{
 await mount(page,`import Nav from '/src/components/Navbar.jsx';${render('R.createElement(Nav)')}`,{'hooks/useHomeContent.js':'export default function useHome(){return {loading:false,navLogo:"ORORA",navLinks:[{label:"Sản phẩm",href:"/#shop"},{label:"Liên hệ",href:"/#contact"}]}}','hooks/useCategories.js':'export default function useCategories(){return {categories:[]}}'});
 if(page.viewportSize().width<=768){await page.getByRole('button',{name:'Mở menu',exact:true}).click();await expect(page.locator('.mobile-drawer.is-open')).toBeVisible();await expect(page.locator('.drawer-close')).toBeVisible();await page.locator('.drawer-close').click();await expect(page.locator('.mobile-drawer')).not.toHaveClass(/is-open/);await page.getByRole('button',{name:'Mở menu',exact:true}).click();await page.locator('.mobile-overlay').click({position:{x:8,y:200}});await expect(page.locator('.mobile-drawer')).not.toHaveClass(/is-open/);await page.getByRole('button',{name:'Mở menu',exact:true}).click();await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'Mở menu',exact:true})).toBeFocused();}
 else await expect(page.locator('.nav-links').getByRole('link',{name:'Tra cứu đơn hàng',exact:true})).toBeVisible();await fit(page);
});

test('checkout keeps a tab draft and remembers contact details only by choice',async({page})=>{
 await mount(page,`import Order from '/src/components/OrderForm.jsx';${render("R.createElement(Order,{product:{id:'1',name:'Mist',price:'349000',volumeOptions:[{id:'small',label:'180 ml'},{id:'large',label:'220 ml',price:'399000'}]},home:{},onClose:()=>{}})")}`);
 const name=page.locator('input[name=name]');
 await name.fill('Khách thử');
 const saved=()=>page.evaluate(()=>localStorage.getItem('orora_checkout_profile_remembered'));
 expect(await saved()).toBeNull();
 await page.reload();
 await expect(name).toHaveValue('Khách thử');
 const remember=page.getByLabel('Ghi nhớ thông tin trên thiết bị này');
 await remember.check();
 expect(JSON.parse(await saved()).name).toBe('Khách thử');
 await remember.uncheck();
 expect(await saved()).toBeNull();
 await page.getByRole('button',{name:'Thay đổi',exact:true}).click();
 await page.locator('label.product-volume-choice').filter({hasText:/180 ml.*349.000/}).click();
 await page.locator('label.product-volume-choice').filter({hasText:/220 ml.*399.000/}).click();
 if(page.viewportSize().width<=768) await expect(page.locator('.checkout-mobile-total')).toContainText('399.000');
});

test('address list scrolls beyond the first forty without typing',async({page})=>{
 await mount(page,`import Address from '/src/components/AddressSelect.jsx';${render("R.createElement(Address,{label:'Địa chỉ',options:Array.from({length:80},(_,i)=>({name:'Phường '+i,code:String(i)})),onChange:()=>{}})")}`);
 await page.getByRole('combobox').click();
 await expect(page.getByRole('option')).toHaveCount(40);
 await page.getByRole('listbox').evaluate(list=>{list.scrollTop=list.scrollHeight;});
 await expect(page.getByRole('option',{name:'Phường 79',exact:true})).toHaveCount(1);
});
