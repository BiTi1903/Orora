import {test,expect} from '@playwright/test';
import {mount,render,adminNav,fit} from './fixtures';

// Khu Email chỉ còn việc về thư: Gửi thư, Thư đã gửi (thư gửi người nhận tin + thư đơn hàng), Thư tự động, Thư cần xử lý.
// Danh sách người nhận nằm ở trang Khách hàng. Xuất Excel là nút trên đầu trang.
async function admin(page){
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/api/**',route=>{
  const url=new URL(route.request().url());let data={};
  if(url.pathname==='/api/admin-orders')data=url.searchParams.has('mailHistory')?{mails:[],scannedOrders:1,nextCursor:null}:{orders:[],nextCursor:null};
  if(url.searchParams.has('mailReviewCount'))data={count:0};
  if(url.searchParams.has('mailReview'))data={rows:[{id:'m1',kind:'order',code:'OW_A1',recipient:'a@example.test',state:'failed',trackable:true,orderId:'o1'}],cursor:null};
  return route.fulfill({json:data});
 });
 await mount(page,`import Admin from '/src/admin/AdminApp.jsx';${render('R.createElement(Admin)')}`,{
  'lib/firebaseAuth.js':'export const auth={currentUser:{getIdToken:async()=>"t"}};export function onAuthStateChanged(auth,callback){callback({uid:"email-hub",email:"admin@example.test"});return ()=>{}}export function signOut(){}',
  'lib/api.js':'export const getProducts=async()=>[];export const getHomeContent=async()=>({});export const explainError=e=>e.message;export const saveHomeContent=async()=>{};',
  'admin/useOrderNotifications.js':'export default function notifications(){return {snapshot:{pendingCount:0},refresh(){},dismiss(){}}}',
  'admin/newsletter-api.js':`export const newsletterRequest=async(body,query)=>query?.mailReview?{rows:[],cursor:null}:query?.mailReviewCount?{count:0}:({contacts:[],campaigns:[],welcome:{subject:'Chào mừng',text:'Nội dung'},orderTemplate:{subject:'Xác nhận',text:'Nội dung'},templates:[],types:[],buyers:[],automations:{},nextCursor:null});`,
 });
 return errors;
}

test('email hub keeps only mail work: sent history merges campaign and order mails, orders link there',async({page})=>{
 const errors=await admin(page);
 await adminNav(page,'Email');
 const tabs=page.getByRole('navigation',{name:'Các mục email'});
 await expect(tabs.getByRole('button')).toHaveText(['Gửi thư','Thư đã gửi','Thư tự động','Thư cần xử lý']);
 await expect(tabs.getByRole('button',{name:'Gửi thư',exact:true})).toHaveAttribute('aria-current','page');
 // Xuất Excel: một nút trên đầu, mở ra 2 loại thư (danh sách khách xuất ở trang Khách hàng).
 await page.locator('summary[aria-label="Xuất Excel"]').click();
 await expect(page.getByRole('menuitem')).toHaveText(['Thư gửi người nhận tin','Thư đơn hàng đã gửi']);
 await page.keyboard.press('Escape');
 await tabs.getByRole('button',{name:'Thư đã gửi',exact:true}).click();
 const kinds=page.getByRole('group',{name:'Loại thư đã gửi'});
 await expect(kinds.getByRole('button',{name:'Thư gửi người nhận tin'})).toHaveAttribute('aria-pressed','true');
 await kinds.getByRole('button',{name:'Thư đơn hàng',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Lịch sử email đơn hàng'})).toBeVisible();
 await tabs.getByRole('button',{name:'Thư tự động',exact:true}).click();
 await expect(tabs.getByRole('button',{name:'Thư tự động',exact:true})).toHaveAttribute('aria-current','page');
 await expect(page.locator('#admin-menu').getByRole('button',{name:'Email',exact:true,includeHidden:true})).toHaveAttribute('aria-current','page');
 // Thư cần xử lý: thông báo lỗi có kiểu chuẩn, ô chọn từng thư dùng kiểu chung.
 await tabs.getByRole('button',{name:'Thư cần xử lý',exact:true}).click();
 await page.getByLabel('Nguồn thư').selectOption('orders');
 await expect(page.locator('.mail-review-row .admin-check')).toHaveCount(1);
 // Đơn hàng: không còn tab Khách hàng riêng (đã gộp vào trang Khách hàng); menu ⋯ dẫn sang khu Email.
 await adminNav(page,'Đơn hàng');
 await expect(page.getByRole('navigation',{name:'Các mục đơn hàng'})).toHaveCount(0);
 await page.locator('summary[aria-label="Thêm thao tác đơn hàng"]').click();
 await page.getByRole('menuitem',{name:'Thư đơn hàng đã gửi (Email)'}).click();
 await expect(page.getByRole('heading',{name:'Lịch sử email đơn hàng'})).toBeVisible();
 await expect(page.getByRole('group',{name:'Loại thư đã gửi'}).getByRole('button',{name:'Thư đơn hàng',exact:true})).toHaveAttribute('aria-pressed','true');
 await adminNav(page,'Đơn hàng');
 await page.locator('summary[aria-label="Thêm thao tác đơn hàng"]').click();
 await page.getByRole('menuitem',{name:'Sửa thư tự động (Email)'}).click();
 await expect(page.getByRole('navigation',{name:'Các mục email'}).getByRole('button',{name:'Thư tự động',exact:true})).toHaveAttribute('aria-current','page');
 await fit(page);
 expect(errors).toEqual([]);
});

for(const old of ['export','order-mails'])test(`the old #${old} address opens the Email area`,async({page})=>{
 await page.addInitScript((hash)=>{if(location.pathname==='/qa-ui'&&!location.hash)history.replaceState(null,'','/qa-ui#'+hash);},old);
 const errors=await admin(page);
 await expect(page.getByRole('navigation',{name:'Các mục email'}).getByRole('button',{name:old==='export'?'Gửi thư':'Thư đã gửi',exact:true})).toHaveAttribute('aria-current','page');
 if(old==='order-mails')await expect(page.getByRole('heading',{name:'Lịch sử email đơn hàng'})).toBeVisible();
 expect(errors).toEqual([]);
});
