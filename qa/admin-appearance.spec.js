import {test,expect} from '@playwright/test';
import {mount,render,fit,adminNav,expandSections} from './fixtures';
import {order,products} from './admin-appearance-data';

async function admin(page){
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/api/**',route=>{
  const url=new URL(route.request().url());let data={};
  if(url.pathname==='/api/analytics')data={updatedAt:1794800000000,recordedSince:null,products:[],series:Array.from({length:Number(url.searchParams.get('days')||7)},(_,i)=>({day:`2026-10-${String(i+1).padStart(2,'0')}`,pageViews:10+i,visitors:5,productClicks:2,paidAmount:250000,paidOrders:1,unpricedPaid:0})),...(url.searchParams.has('sales')?{sales:{daily:Array.from({length:Number(url.searchParams.get('days')||7)},(_,i)=>({day:`2026-10-${String(i+1).padStart(2,'0')}`,orders:1+(i%3),paidOrders:1,revenue:250000+i*40000})),previous:{orders:7,paidOrders:6,revenue:1900000,averageOrder:316667,visitors:30,conversion:23.33,pageViews:80,productClicks:10,returningRate:25},summary:{gmv:2600000,codPendingAmount:250000,codPendingOrders:2,uniqueBuyers:8,repeatBuyers:1,repeatRate:12.5,returningBuyers:3,newBuyers:5,returningRate:37.5,returningRevenue:950000,returningRevenueShare:40.43,historyChecked:true},totals:{orders:9,cancelled:1,paidOrders:7,revenue:2350000,averageOrder:335714,visitors:35,conversion:25.71},products:[{id:'appearance-1',name:'Sản phẩm minh họa',views:120,orders:9,paidOrders:7,units:11,revenue:2350000,conversion:7.5}],sources:[{source:'facebook',label:'Facebook',orders:6,paidOrders:5,revenue:1700000,share:72.34,campaigns:['tet']},{source:'unknown',label:'Chưa ghi nhận (đơn trước khi có tính năng)',orders:3,paidOrders:2,revenue:650000,share:27.66,campaigns:[]}],promotions:[{code:'THANKS',orders:3,paidOrders:3,discount:150000,revenue:900000}]}}:{})};
  if(url.pathname==='/api/inventory')data=url.searchParams.has('pending')?{pending:{},nextCursor:null}:{items:products.map(p=>({...p,quantity:25})),nextCursor:null};
  if(url.pathname==='/api/addresses')data={items:[{code:'01',name:'Hà Nội'}]};
  if(url.pathname==='/api/admin-orders')data=url.searchParams.has('whoami')?{ok:true,uid:'appearance-admin',permissions:{orders:true,newsletter:true,full:true}}:url.searchParams.has('mailHistory')?{mails:[],scannedOrders:1,nextCursor:null}:url.searchParams.has('id')?{order,mails:[],activities:[]}:{orders:[order],nextCursor:null};
  if(url.searchParams.has('mailReviewCount'))data={count:0};
  if(url.searchParams.has('mailReview'))data={rows:[],cursor:null};
  if(url.searchParams.has('reviews'))data={reviews:[{id:'o__serum',productId:'serum',productName:'Sản phẩm minh họa',rating:5,text:'Rất hợp da, sẽ mua lại.',displayName:'Anh N.',orderCode:'OW_DEMO',status:url.searchParams.get('reviews'),createdAt:1794800000000}],pendingCount:1};
  if(url.searchParams.has('reviewPendingCount'))data={count:1};
  if(url.pathname==='/api/chat')data={configured:true};
  return route.fulfill({json:data});
 });
 await mount(page,`import Admin from '/src/admin/AdminApp.jsx';${render('R.createElement(Admin)')}`,{
  'lib/firebaseAuth.js':'export const auth={currentUser:{getIdToken:async()=>"fixture-token"}};export function onAuthStateChanged(auth,callback){callback({uid:"appearance-admin",email:"admin@example.test"});return ()=>{}}export function signOut(){}',
  'lib/api.js':`import {home,products} from '/qa/admin-appearance-data.js';export const getProducts=async()=>products;export const getProduct=async()=>products[0];export const getHomeContent=async()=>structuredClone(home);export const explainError=error=>error.message;export const saveHomeContent=async()=>{throw Error('Appearance audit must not save')};export const removeProduct=saveHomeContent,saveProduct=saveHomeContent,saveCategory=saveHomeContent,setProductCategory=saveHomeContent;`,
  'hooks/useHomeContent.js':`import {home} from '/qa/admin-appearance-data.js';export default function content(){return {...home,loading:false}}`,
  'hooks/useProducts.js':`import {products} from '/qa/admin-appearance-data.js';export default function content(){return {products,loading:false}}`,
  'hooks/useCategories.js':'export default function categories(){return {categories:[{id:"care",name:"Chăm sóc"}],loading:false}}',
  'admin/useOrderNotifications.js':'export default function notifications(){return {snapshot:{pendingCount:1},refresh(){},dismiss(){}}}',
  'admin/newsletter-api.js':`export const newsletterRequest=async(body,query)=>query?.customers?{orderAccess:true,truncated:false,customers:[{key:'e:reader@example.test',email:'reader@example.test',phone:'0901234567',name:'Khách minh họa',subscriberId:'contact-1',subscription:'active',source:'checkout',subscribedAt:1794800000000,welcome:'',orders:2,cancelled:0,quotes:0,spent:1250000,paid:1250000,firstOrderAt:1794700000000,lastOrderAt:1794800000000,lastOrderId:'demo',lastOrderCode:'OW_DEMO',lastCompletedAt:0}]}:({contacts:[{id:'contact-1',email:'reader@example.test',status:'active'}],campaigns:[],welcome:{subject:'Chào mừng',text:'Nội dung thư minh họa'},orderTemplate:{subject:'Xác nhận đơn hàng',text:'Nội dung xác nhận minh họa'},templates:[],types:[],buyers:[],nextCursor:null});`,
 });
 await expect(page.locator('.admin-shell')).toBeVisible();
 return errors;
}
async function audit(page){
 const issues=await page.locator('.admin-main').evaluate(root=>[...root.querySelectorAll('input,select,textarea')].flatMap(el=>{
  const box=el.getBoundingClientRect();if(!box.width||!box.height||el.closest('[data-admin-preview],.builder-preview,dialog,details:not([open])'))return [];
  const css=getComputedStyle(el),type=el.type;
  const label=el.getAttribute('aria-label')||el.id||el.outerHTML.slice(0,100);
  if(el.getAttribute('role')==='switch')return box.width===44&&box.height===26?[]:[`Switch stretched: ${label} ${box.width}x${box.height}`];
  if(['checkbox','radio'].includes(type))return box.width<=24&&box.height<=24&&parseFloat(css.paddingLeft)===0?[]:[`Choice stretched: ${label} ${box.width}x${box.height}`];
  if(type==='range')return box.height<=32?[]:[`Range stretched: ${label}`];
  if(['color','hidden','file'].includes(type))return [];
  if(el.tagName==='SELECT'&&!el.multiple&&css.backgroundImage==='none')return [`Missing dropdown arrow: ${label}`];
  return css.borderTopStyle!=='none'&&parseFloat(css.borderRadius)>=7&&box.height>=38?[]:[`Unstyled field: ${label} (${css.borderTopStyle},${css.borderRadius},${box.height})`];
 }));
 expect(issues).toEqual([]);await expect(page.locator('.admin-main .admin-error:visible')).toHaveCount(0);await fit(page);
}
async function shot(page,testInfo,name){if([390,1440].includes(page.viewportSize().width))await page.screenshot({path:testInfo.outputPath(`${name}.png`),fullPage:true});}

test('all admin pages use styled controls and fit the viewport',async({page},testInfo)=>{
 test.setTimeout(90000);const errors=await admin(page);
 const menuToggle=page.getByRole('button',{name:'Mở menu',exact:true});if(await menuToggle.isVisible())await menuToggle.click();
 await page.locator('.admin-account > summary').click();await expect(page.getByRole('button',{name:'Đăng xuất'})).toHaveCSS('min-height','44px');await page.locator('.admin-account > summary').click();

 for(const name of ['Tổng quan','Đơn hàng','Kiểm kho','Phí vận chuyển','Giao diện web','Sản phẩm','Thống kê','Khách hàng','Đánh giá','Email','Chat AI','Cài đặt','Thanh toán']){
  await adminNav(page,name);
  await expect(page.locator('#admin-menu').getByRole('button',{name:['Phí vận chuyển','Chat AI','Thanh toán'].includes(name)?'Cài đặt':name,exact:true,includeHidden:true})).toHaveAttribute('aria-current','page');
  await expect(page.getByText('Đang tải mục quản trị…',{exact:true})).toHaveCount(0);await expect(page.locator('.admin-main [aria-busy="true"], .analytics-skeleton')).toHaveCount(0);
  await audit(page);
  if(name==='Đơn hàng' && page.viewportSize().width===390) {
   const heading=await page.locator('.orders-workspace h1').boundingBox();
   expect(heading.y).toBeLessThan(110);
   const first=await page.locator('.order-code-link').first().boundingBox();
   expect(first.y).toBeLessThan(500);
  }
  await shot(page,testInfo,name);
 }
 await adminNav(page,'Email');
 for(const name of ['Thư cần xử lý','Thư đã gửi','Thư tự động','Gửi thư']){
  await page.getByRole('navigation',{name:'Các mục email'}).getByRole('button',{name,exact:true}).click();
  await expect(page.getByRole('navigation',{name:'Các mục email'}).getByRole('button',{name,exact:true})).toHaveAttribute('aria-current','page');
  await expect(page.locator('#admin-menu').getByRole('button',{name:'Email',exact:true,includeHidden:true})).toHaveAttribute('aria-current','page');
  await expect(page.locator('.admin-main [aria-busy="true"]')).toHaveCount(0);await audit(page);await shot(page,testInfo,`email-${name}`);
 }
 expect(errors).toEqual([]);
});
test('builder cart/checkout controls and store payment/lookup tabs are usable',async({page},testInfo)=>{
 test.setTimeout(90000);const errors=await admin(page);const nav=page.getByRole('navigation',{name:'Menu quản trị'});
 await adminNav(page,'Giao diện web');
 await page.locator('.builder-sections').getByRole('button',{name:/Navbar/}).click();
 await page.getByLabel('Chọn thành phần cần sửa',{exact:true}).selectOption('navCart');
 const choice=page.getByLabel('Hiện giỏ hàng',{exact:true});await expect(choice).toHaveCSS('appearance','none');await expect(choice).toHaveCSS('background-image',/radial-gradient/);await expect(choice).toBeChecked();await choice.uncheck();await expect(choice).not.toBeChecked();await choice.check();await choice.focus();await page.keyboard.press('Space');await expect(choice).not.toBeChecked();await page.keyboard.press('Space');await expect(choice).toBeChecked();
 await expect(page.locator('.cart-selection-preview input[type=number]')).toHaveCSS('border-top-style','none');
 const input=page.getByLabel('Tên nút giỏ hàng',{exact:true});await input.fill('Túi sản phẩm');await input.focus();await expect(input).toBeFocused();await expect(input).toHaveCSS('outline-style','solid');
 await audit(page);await shot(page,testInfo,'builder-cart');
 await expandSections(page);await page.locator('.builder-sections').getByRole('button',{name:/Chi tiết SP/}).click();
 await page.getByLabel('Chọn thành phần cần sửa',{exact:true}).selectOption('pdPurchaseOptions');
 await audit(page);await shot(page,testInfo,'builder-checkout');
 await page.locator('summary[aria-label="Thao tác khác cho mục này"]').click();await expect(page.getByRole('menuitem',{name:'Khôi phục mặc định mục này…'})).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByRole('menuitem',{name:'Khôi phục mặc định mục này…'})).toBeHidden();
 const eye=page.getByRole('switch',{name:'Hiển thị Hero trên website'});await expect(eye).toHaveAttribute('aria-checked','true');await eye.click();await expect(eye).toHaveAttribute('aria-checked','false');await expect(eye).toHaveCSS('background-color','rgb(251, 230, 236)');await eye.click();await expect(eye).toHaveAttribute('aria-checked','true');
 await page.locator('.builder-site-style > summary').click();
 await page.getByLabel('Màu nhấn (nút, liên kết, điểm nhấn)',{exact:true}).fill('#2f6f5e');
 await expect.poll(()=>page.locator('.builder-canvas iframe').first().evaluate(frame=>frame.contentDocument.documentElement.style.getPropertyValue('--rose-deep'))).toBe('#2f6f5e');
 await expect(page.locator('.builder-save-state')).toHaveText('Có thay đổi chưa lưu');
 await shot(page,testInfo,'builder-site-style');await page.locator('.builder-site-style > summary').click();
 await expect(nav.getByRole('button',{name:'Cửa hàng',exact:true})).toHaveCount(0);
 for(const name of ['Kênh mua & thanh toán','Tra cứu đơn hàng']){await expandSections(page);await page.locator('.builder-section-item').filter({hasText:name}).click();await audit(page);await shot(page,testInfo,`store-${name}`);}
 expect(errors).toEqual([]);
});
test('product editor and chat details keep coherent fields and compact choice controls',async({page},testInfo)=>{
 test.setTimeout(90000);const errors=await admin(page);
 await adminNav(page,'Sản phẩm');await page.getByRole('button',{name:'Sửa',exact:true}).click();
 await expect(page.getByLabel('Tên sản phẩm',{exact:true})).toHaveValue('Sản phẩm minh họa');
 const productTabs=page.getByRole('navigation',{name:'Các phần chỉnh sửa sản phẩm'});
 for(const name of ['Thông tin','Giá & dung tích','Hình ảnh','Nội dung','Đánh giá']){await productTabs.getByRole('button',{name,exact:true}).click();await audit(page);await shot(page,testInfo,`product-${name}`);}
 await productTabs.getByRole('button',{name:'Thông tin',exact:true}).click();await shot(page,testInfo,'product-editor');
 await adminNav(page,'Chat AI');
 const chatTabs=page.getByRole('navigation',{name:'Các phần thiết lập Chat AI'});
 await expect(chatTabs).toBeVisible();for(const button of await chatTabs.getByRole('button').all()){await button.click();await audit(page);}
 await shot(page,testInfo,'chat');expect(errors).toEqual([]);
});

test('email workflows, order details and radio choices share the theme without writes',async({page},testInfo)=>{
 test.setTimeout(90000);const errors=await admin(page);
 await adminNav(page,'Email');const emailTabs=page.getByRole('navigation',{name:'Các mục email'});await expect(emailTabs).toBeVisible();await expect(emailTabs.getByRole('button')).toHaveCount(4);
 for(const name of ['Gửi thư','Thư đã gửi']){await emailTabs.getByRole('button',{name,exact:true}).click();await audit(page);}
 await page.getByRole('group',{name:'Loại thư đã gửi'}).getByRole('button',{name:'Thư đơn hàng',exact:true}).click();await expect(page.getByRole('heading',{name:'Lịch sử email đơn hàng'})).toBeVisible();await audit(page);
 await shot(page,testInfo,'email-templates');
 await adminNav(page,'Đơn hàng');await page.getByRole('button',{name:'Xem đơn OW_DEMO',exact:true}).click();
 await expect(page.locator('.order-status-steps [aria-current=step]')).toHaveText('Mới nhận');await expect(page.locator('.order-status-steps input')).toHaveCount(0);await audit(page);await shot(page,testInfo,'order-details');await page.getByRole('dialog',{name:'Đơn OW_DEMO',exact:true}).getByRole('button',{name:'Đóng cửa sổ',exact:true}).click();
 await adminNav(page,'Khách hàng');await page.getByRole('button',{name:'Xem khách Khách minh họa',exact:true}).click();
 const profile=page.getByRole('dialog',{name:'Khách minh họa',exact:true});await expect(profile.getByRole('button',{name:'Mở đơn OW_DEMO'})).toBeVisible();await shot(page,testInfo,'customer-profile');await profile.getByRole('button',{name:'Đóng hồ sơ khách',exact:true}).click();
 expect(errors).toEqual([]);
});
test('shared product settings and image forms fit without unstyled fields',async({page},testInfo)=>{
 test.setTimeout(90000);const errors=await admin(page);
 await adminNav(page,'Sản phẩm');await expect(page.getByRole('button',{name:'Thiết lập dùng chung',exact:true})).toHaveCount(0);
 await adminNav(page,'Giao diện web');
 for(const name of ['Cam kết & chính sách','Danh mục sản phẩm','Slogan sản phẩm','Chọn theo nhu cầu','FAQ sản phẩm']){await expandSections(page);await page.locator('.builder-section-item').filter({hasText:name}).click();await audit(page);}
 await shot(page,testInfo,'shared-products');expect(errors).toEqual([]);
});
test('login labels, autofill and mobile field sizes stay usable',async({page},testInfo)=>{
 await mount(page,`import Login from '/src/admin/AdminLogin.jsx';${render('R.createElement(Login)')}`,{'lib/firebaseAuth.js':'export const auth={};','lib/firebase.js':'export const firebaseConfigured=true;'});
 const email=page.getByLabel('Email',{exact:true}),password=page.getByLabel('Mật khẩu',{exact:true});await email.fill('admin@example.test');await password.fill('fixture-password');
 await expect(email).toHaveAttribute('autocomplete','username');await expect(password).toHaveAttribute('autocomplete','current-password');
 await email.focus();await expect(email).toHaveCSS('outline-style','solid');await expect(email).toHaveCSS('font-size',page.viewportSize().width<=800?'16px':'14px');await fit(page);await shot(page,testInfo,'login');
});

test('customer checkout and FAQ previews keep website controls instead of admin controls',async({page})=>{
 await mount(page,`import Settings from '/src/admin/builder/CheckoutSettings.jsx';import Preview from '/src/components/OrderFormPreview.jsx';import {ProductFaq} from '/src/components/ProductDiscovery.jsx';import {DEFAULT_PRODUCT_FAQ} from '/src/lib/product-discovery.js';${render("R.createElement(R.Fragment,null,R.createElement('div',{'data-baseline':''},R.createElement(Preview)),R.createElement('main',{className:'admin-main'},R.createElement(Settings,{value:{},onChange:()=>{}}),R.createElement('div',{'data-admin-preview':''},R.createElement(ProductFaq,{preview:true,value:DEFAULT_PRODUCT_FAQ}))))")}`,{'lib/api.js':`export const getHomeContent=async()=>({});export const getProducts=async()=>[];export const saveHomeContent=async()=>{};export const explainError=e=>e.message;`});
 await page.getByText('Xem trước form đặt hàng',{exact:true}).click();
 const baseline=page.locator('[data-baseline] .website-order input[name=name]'),embedded=page.locator('.admin-main [data-admin-preview] .website-order input[name=name]');
 for(const property of ['padding','border-radius','font-size','line-height','opacity','background-color'])await expect(embedded).toHaveCSS(property,await baseline.evaluate((el,key)=>getComputedStyle(el).getPropertyValue(key),property));
 const baselineChoice=page.locator('[data-baseline] .order-consent input[name=consent]'),previewChoice=page.locator('.admin-main [data-admin-preview] .order-consent input[name=consent]');
 await expect(previewChoice).toHaveCSS('appearance',await baselineChoice.evaluate(el=>getComputedStyle(el).appearance));
 const summary=page.locator('[data-admin-preview] .product-faq summary').first();await expect(summary).toBeVisible();await expect(summary).toHaveCSS('display','list-item');await expect(summary).toHaveCSS('padding','0px');await expect(summary).toHaveCSS('border-top-style','none');await summary.click();await expect(summary.locator('..')).toHaveAttribute('open','');
});
