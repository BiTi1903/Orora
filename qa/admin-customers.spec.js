import {test,expect} from '@playwright/test';
import {mount,render,adminNav,fit} from './fixtures';

// Khách hàng: một danh sách cho người đăng ký nhận tin + người đặt hàng (mỗi người một dòng, có Loại và Nhận email).
const DAY=86400000,NOW=Date.now();
const customers=[
 {key:'e:lan@example.test',email:'lan@example.test',phone:'0901234567',name:'Nguyễn Thị Lan',subscriberId:'a'.repeat(64),subscription:'active',source:'checkout',subscribedAt:NOW-20*DAY,welcome:'',orders:3,cancelled:1,quotes:0,spent:1500000,paid:900000,firstOrderAt:NOW-20*DAY,lastOrderAt:NOW-2*DAY,lastOrderId:'o-lan',lastOrderCode:'OW_LAN2',lastCompletedAt:NOW-10*DAY},
 {key:'e:reader@example.test',email:'reader@example.test',phone:'',name:'',subscriberId:'b'.repeat(64),subscription:'active',source:'website-newsletter',subscribedAt:NOW-3*DAY,welcome:'accepted',orders:0,cancelled:0,quotes:0,spent:0,paid:0,firstOrderAt:0,lastOrderAt:0,lastOrderId:'',lastOrderCode:'',lastCompletedAt:0},
 {key:'e:gone@example.test',email:'gone@example.test',phone:'',name:'Khách đã hủy',subscriberId:'c'.repeat(64),subscription:'unsubscribed',source:'website-newsletter',subscribedAt:NOW-50*DAY,welcome:'accepted',orders:1,cancelled:0,quotes:0,spent:300000,paid:300000,firstOrderAt:NOW-40*DAY,lastOrderAt:NOW-40*DAY,lastOrderId:'o-gone',lastOrderCode:'OW_GONE',lastCompletedAt:NOW-38*DAY},
 {key:'p:0912345678',email:'',phone:'0912 345 678',name:'Khách cũ',subscriberId:'',subscription:'',source:'',subscribedAt:0,welcome:'',orders:1,cancelled:0,quotes:0,spent:250000,paid:0,firstOrderAt:NOW-90*DAY,lastOrderAt:NOW-90*DAY,lastOrderId:'o-old',lastOrderCode:'OW_OLD',lastCompletedAt:0},
];
async function admin(page){
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.exposeFunction('__manage',(body)=>body);
 await mount(page,`import Admin from '/src/admin/AdminApp.jsx';${render('R.createElement(Admin)')}`,{
  'lib/firebaseAuth.js':'export const auth={currentUser:{getIdToken:async()=>"t"}};export function onAuthStateChanged(auth,callback){callback({uid:"customers-admin",email:"admin@example.test"});return ()=>{}}export function signOut(){}',
  'lib/api.js':'export const getProducts=async()=>[];export const getHomeContent=async()=>({});export const explainError=e=>e.message;export const saveHomeContent=async()=>{};',
  'admin/useOrderNotifications.js':'export default function notifications(){return {snapshot:{pendingCount:0},refresh(){},dismiss(){}}}',
  'admin/order-api.js':`export const MAIL_STATES={};export const orderRequest=async(body,query)=>{if(query?.q){window.__orderQueries=[...(window.__orderQueries||[]),query.q];return {orders:query.q==='lan@example.test'?[{id:'o-lan',code:'OW_LAN2',status:'new',createdAt:${NOW-2*DAY},totalAmount:500000,paymentMethod:'cod',paymentStatus:'unpaid',customer:{name:'Nguyễn Thị Lan'}},{id:'o-lan1',code:'OW_LAN1',status:'completed',createdAt:${NOW-10*DAY},totalAmount:1000000,paymentStatus:'paid',customer:{name:'Nguyễn Thị Lan'}}]:[]}}return {count:0,orders:[]}};`,
  'admin/newsletter-api.js':`const customers=${JSON.stringify(customers)};export const newsletterRequest=async(body,query)=>{if(body?.action==='manageContacts'){window.__managed=[...(window.__managed||[]),body];return {updated:body.ids.map(id=>({id,status:body.operation==='pause'?'paused':'active'})),skipped:[],message:'Đã tạm ngưng '+body.ids.length+' email.'}}if(query?.customers)return {orderAccess:true,truncated:false,scannedOrders:5,scannedContacts:3,customers};if(query?.mailReviewCount)return {count:0};return {contacts:[],campaigns:[],welcome:{subject:'Chào',text:'Nội dung'},orderTemplate:{subject:'Xác nhận',text:'Nội dung'},templates:[],types:[],nextCursor:null}};`,
  'admin/OrdersAdmin.jsx':'import {R} from "/qa/runtime.js";export default function Orders(props){return R.createElement("section",null,R.createElement("h1",null,"Đơn hàng"),R.createElement("p",{"data-testid":"pending"},JSON.stringify(props.pendingRequest||null)))}',
 });
 await adminNav(page,'Khách hàng');
 await expect(page.getByRole('heading',{name:'Khách hàng',level:1})).toBeVisible();
 return errors;
}
const views=page=>page.getByRole('group',{name:'Nhóm khách hàng'});
const list=page=>page.getByRole('region',{name:'Danh sách khách hàng'});
const rows=page=>list(page).locator('tbody tr');

test('one customer list shows type, email consent, orders and quick views',async({page},testInfo)=>{
 const errors=await admin(page);
 await expect(rows(page)).toHaveCount(4);
 const lan=rows(page).filter({hasText:'Nguyễn Thị Lan'});
 await expect(lan.locator('.customer-type')).toHaveText(['Nhận tin khi đặt','Đặt hàng','Mua lại','VIP']);
 await expect(lan).toContainText('Đang nhận tin');await expect(lan).toContainText('1 đơn hủy');await expect(lan).toContainText('1.500.000');
 await expect(rows(page).filter({hasText:'reader@example.test'}).locator('.customer-type')).toHaveText(['Đăng ký nhận tin']);
 // Nhóm xem nhanh có số đếm.
 for(const [name,count] of [['Tất cả',4],['Đang nhận tin',2],['Đã mua',3],['Chưa mua',1],['Mua lại',1],['VIP',1],['Nên nhắc mua lại',1],['Không nhận tin',1]])await expect(views(page).getByRole('button',{name:new RegExp('^'+name)})).toContainText(String(count));
 await views(page).getByRole('button',{name:/^Chưa mua/}).click();
 await expect(rows(page)).toHaveCount(1);await expect(list(page)).toContainText('reader@example.test');
 await views(page).getByRole('button',{name:/^Tất cả/}).click();
 // Tìm theo SĐT (kể cả khi gõ +84) và theo mã đơn.
 await page.getByLabel('Tìm khách hàng').fill('+84912345678');
 await expect(rows(page)).toHaveCount(1);await expect(list(page)).toContainText('Khách cũ');
 await page.getByLabel('Tìm khách hàng').fill('ow_gone');await expect(list(page)).toContainText('Khách đã hủy');
 await page.getByRole('button',{name:'Xóa bộ lọc'}).click();
 await page.getByLabel('Sắp xếp').selectOption('spent');
 await expect(rows(page).nth(0)).toContainText('Nguyễn Thị Lan');
 await page.screenshot({path:testInfo.outputPath('customers.png'),fullPage:true});
 await fit(page);expect(errors).toEqual([]);
});

test('customer profile lists their orders and opens one in Orders',async({page},testInfo)=>{
 const errors=await admin(page);
 await list(page).getByRole('button',{name:'Xem khách Nguyễn Thị Lan'}).click();
 const profile=page.getByRole('dialog',{name:'Nguyễn Thị Lan',exact:true});
 await expect(profile.getByText('Chọn nhận tin khi đặt hàng',{exact:false})).toBeVisible();
 await expect(profile.getByRole('button',{name:/Mở đơn OW_/})).toHaveCount(2);
 await expect.poll(()=>page.evaluate(()=>window.__orderQueries)).toEqual(['lan@example.test']);
 await expect(profile.getByRole('button',{name:'Cho nhận tin lại'})).toHaveCount(0);
 await page.screenshot({path:testInfo.outputPath('profile.png')});
 await profile.getByRole('button',{name:'Mở đơn OW_LAN1'}).click();
 await expect(page.getByRole('heading',{name:'Đơn hàng',level:1})).toBeVisible();
 await expect(page.getByTestId('pending')).toHaveText('{"id":"o-lan1","allStatuses":true}');
 // Khách đã tự hủy nhận tin: không có nút bật lại, có giải thích.
 await adminNav(page,'Khách hàng');
 await list(page).getByRole('button',{name:'Xem khách Khách đã hủy'}).click();
 const gone=page.getByRole('dialog',{name:'Khách đã hủy',exact:true});
 await expect(gone).toContainText('Khách cần tự đăng ký lại');
 await expect(gone.getByRole('button',{name:'Cho nhận tin lại'})).toHaveCount(0);
 await expect(gone.getByRole('button',{name:'Gửi email'})).toHaveCount(0);
 expect(errors).toEqual([]);
});

test('picked customers can be emailed (only those receiving news) or paused',async({page})=>{
 const errors=await admin(page);
 await list(page).getByRole('checkbox',{name:'Chọn Nguyễn Thị Lan'}).check();
 await list(page).getByRole('checkbox',{name:'Chọn Khách đã hủy'}).check();
 const bar=page.getByRole('region',{name:'Thao tác với khách đã chọn'});
 await expect(bar).toContainText('Đã chọn 2 khách · 1 đang nhận tin');
 await bar.locator('summary[aria-label="Đổi trạng thái nhận email"]').click();
 await bar.getByRole('menuitem',{name:'Tạm ngưng nhận tin'}).click();
 const dialog=page.getByRole('dialog',{name:'Tạm ngưng nhận tin'});
 await expect(dialog).toContainText('1 khách không phù hợp sẽ được bỏ qua');
 await dialog.getByRole('button',{name:'Tạm ngưng',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.__managed)).toEqual([{action:'manageContacts',operation:'pause',ids:['a'.repeat(64)]}]);
 await expect(rows(page).filter({hasText:'Nguyễn Thị Lan'})).toContainText('Tạm ngưng');
 // Gửi email: mở Email › Gửi thư với đúng người đang nhận tin đã chọn.
 await list(page).getByRole('checkbox',{name:'Chọn reader@example.test'}).check();
 await bar.getByRole('button',{name:'Gửi email (1)'}).click();
 await expect(page.getByRole('navigation',{name:'Các mục email'}).getByRole('button',{name:'Gửi thư',exact:true})).toHaveAttribute('aria-current','page');
 await expect(page.getByText('Đã chọn 1 người nhận (tối đa 100).')).toBeVisible();
 await expect(page.getByRole('region',{name:'Chọn người nhận thư'}).getByRole('checkbox',{name:'reader@example.test'})).toBeChecked();
 expect(errors).toEqual([]);
});
