import {test,expect} from '@playwright/test';
import {mount,render,adminNav,fit} from './fixtures';

// Khu Email gom mọi việc về thư: thư đơn hàng + thư tự động chuyển từ Đơn hàng sang, Xuất Excel là nút trên đầu trang.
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

test('email hub holds order mails and automated mails, export lives in the header and orders link there',async({page})=>{
 const errors=await admin(page);
 await adminNav(page,'Email');
 const tabs=page.getByRole('navigation',{name:'Các mục email'});
 await expect(tabs.getByRole('button')).toHaveText(['Danh sách email','Gửi thư','Đã gửi','Thư đơn hàng','Thư tự động','Thư cần xử lý']);
 // Xuất Excel: một nút trên đầu, mở ra 3 danh sách.
 await page.locator('summary[aria-label="Xuất Excel"]').click();
 await expect(page.getByRole('menuitem')).toHaveText(['Email đã đăng ký','Thư đã gửi','Thư đơn hàng đã gửi']);
 await page.keyboard.press('Escape');
 await tabs.getByRole('button',{name:'Thư đơn hàng',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Lịch sử email đơn hàng'})).toBeVisible();
 await expect(page).toHaveTitle(/^Thư đơn hàng · /);
 await tabs.getByRole('button',{name:'Thư tự động',exact:true}).click();
 await expect(tabs.getByRole('button',{name:'Thư tự động',exact:true})).toHaveAttribute('aria-current','page');
 await expect(page.locator('#admin-menu').getByRole('button',{name:'Email',exact:true,includeHidden:true})).toHaveAttribute('aria-current','page');
 // Thư cần xử lý: thông báo lỗi có kiểu chuẩn, ô chọn từng thư dùng kiểu chung.
 await tabs.getByRole('button',{name:'Thư cần xử lý',exact:true}).click();
 await page.getByLabel('Nguồn thư').selectOption('orders');
 await expect(page.locator('.mail-review-row .admin-check')).toHaveCount(1);
 // Đơn hàng: chỉ còn Danh sách đơn + Khách hàng; menu ⋯ dẫn sang khu Email.
 await adminNav(page,'Đơn hàng');
 await expect(page.getByRole('navigation',{name:'Các mục đơn hàng'}).getByRole('button')).toHaveText(['Danh sách đơn','Khách hàng']);
 await page.locator('summary[aria-label="Thêm thao tác đơn hàng"]').click();
 await page.getByRole('menuitem',{name:'Sửa thư tự động (Email)'}).click();
 await expect(page.getByRole('navigation',{name:'Các mục email'}).getByRole('button',{name:'Thư tự động',exact:true})).toHaveAttribute('aria-current','page');
 await fit(page);
 expect(errors).toEqual([]);
});

test('the old export address opens the email list',async({page})=>{
 await page.addInitScript(()=>{if(location.pathname==='/qa-ui'&&!location.hash)history.replaceState(null,'','/qa-ui#export');});
 const errors=await admin(page);
 await expect(page.getByRole('navigation',{name:'Các mục email'}).getByRole('button',{name:'Danh sách email',exact:true})).toHaveAttribute('aria-current','page');
 expect(errors).toEqual([]);
});
