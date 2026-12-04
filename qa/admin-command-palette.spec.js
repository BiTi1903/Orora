import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';

// Ctrl+K / ⌘K: hộp Tìm nhanh tìm trang Admin, đơn hàng (mã, SĐT), sản phẩm và mục chỉnh giao diện.
async function admin(page){
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 const modules={
  'lib/firebaseAuth.js':'export const auth={};export function onAuthStateChanged(auth,callback){callback({uid:"palette-admin",email:"admin@example.test"});return ()=>{}}export function signOut(){}',
  'lib/api.js':'export const getProducts=async()=>[{id:"p1",name:"Gel dưỡng ẩm",number:3,slug:"gel-duong-am"},{id:"p2",name:"Sữa rửa mặt",number:4}];export const getHomeContent=async()=>({});export const explainError=e=>e.message;',
  'admin/useOrderNotifications.js':'export default function notifications(){return {snapshot:{pendingCount:0},refresh(){},dismiss(){}}}',
  'admin/newsletter-api.js':'export const newsletterRequest=async()=>({});',
  'admin/order-api.js':'export const orderRequest=async(id,query)=>{const q=query?.q||"";window.__orderQueries=[...(window.__orderQueries||[]),q];return {ok:true,permissions:{orders:true,newsletter:true,full:true},orders:q?[{id:"o1",code:"OW_ABC123",status:"new",customer:{name:"Trần Thị B",phone:"0901234567"}}]:[]}};',
  'admin/OrdersAdmin.jsx':'import {R} from "/qa/runtime.js";export default function Orders(props){return R.createElement("section",null,R.createElement("h1",null,"Đơn hàng"),R.createElement("p",{"data-testid":"pending"},JSON.stringify(props.pendingRequest||null)))}',
  'admin/ProductsAdmin.jsx':'import {R} from "/qa/runtime.js";export default function Products(props){return R.createElement("section",null,R.createElement("h1",null,"Sản phẩm"),R.createElement("p",{"data-testid":"product-request"},JSON.stringify(props.openRequest||null)))}',
  'admin/Dashboard.jsx':'import {R} from "/qa/runtime.js";export default function Dash(){return R.createElement("section",null,R.createElement("h1",null,"Tổng quan"))}',
 };
 await mount(page,`import Admin from '/src/admin/AdminApp.jsx';${render('R.createElement(Admin)')}`,modules);
 await expect(page.getByRole('heading',{name:'Tổng quan',level:1})).toBeVisible();
 return errors;
}
const palette=page=>page.getByRole('dialog',{name:'Tìm nhanh'});
const input=page=>palette(page).getByRole('combobox',{name:'Tìm trang, đơn hàng, khách hoặc sản phẩm'});

test('Ctrl+K opens quick search; pages, orders, phone search and products open the right screen',async({page},testInfo)=>{
 const errors=await admin(page);
 await page.keyboard.press('Control+k');
 await expect(palette(page)).toBeVisible();
 await expect(input(page)).toBeFocused();
 // Trang quản trị: gõ, Enter mở trang đầu tiên.
 await input(page).fill('phieu giao');
 await expect(palette(page).getByRole('option',{name:/Phiếu giao hàng/}).first()).toHaveAttribute('aria-selected','true');
 await page.keyboard.press('Enter');
 await expect(palette(page)).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'Phiếu giao hàng',level:1})).toBeVisible();
 // Mã đơn: kết quả từ máy chủ, mũi tên chọn rồi Enter mở đơn.
 await page.keyboard.press('Control+k');
 await input(page).fill('OW_ABC');
 const order=palette(page).getByRole('option',{name:/OW_ABC123 · Trần Thị B/});
 await expect(order).toBeVisible();
 await expect(palette(page).getByRole('option',{name:/Tìm “OW_ABC” trong Đơn hàng/})).toBeVisible();
 await page.screenshot({path:testInfo.outputPath('palette.png')});
 await fit(page);
 await order.click();
 await expect(page.getByRole('heading',{name:'Đơn hàng',level:1})).toBeVisible();
 await expect(page.getByTestId('pending')).toHaveText('{"id":"o1","allStatuses":true}');
 // SĐT: lựa chọn mở mọi đơn của số này; mũi tên xuống tới nó.
 await page.keyboard.press('Control+k');
 await input(page).fill('0901234567');
 const phone=palette(page).getByRole('option',{name:/Mọi đơn của SĐT 0901234567/});
 await expect(phone).toBeVisible();
 await expect(palette(page).getByRole('option',{name:/OW_ABC123/})).toBeVisible();
 await page.keyboard.press('ArrowDown');
 await expect(phone).toHaveAttribute('aria-selected','true');
 await page.keyboard.press('Enter');
 await expect(page.getByTestId('pending')).toHaveText('{"allStatuses":true,"search":"0901234567"}');
 // Sản phẩm: mở đúng sản phẩm để sửa.
 await page.keyboard.press('Control+k');
 await input(page).fill('gel');
 await palette(page).getByRole('option',{name:/Gel dưỡng ẩm/}).click();
 await expect(page.getByRole('heading',{name:'Sản phẩm',level:1})).toBeVisible();
 await expect(page.getByTestId('product-request')).toHaveText('{"id":"p1"}');
 // Esc đóng.
 await page.keyboard.press('Control+k');
 await expect(palette(page)).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(palette(page)).toHaveCount(0);
 expect(errors).toEqual([]);
});

test('quick search button sits in the phone top bar or the desktop side menu',async({page})=>{
 await admin(page);
 const phone=page.viewportSize().width<=800;
 const button=phone?page.locator('.admin-mobilebar').getByRole('button',{name:'Tìm nhanh',exact:true}):page.getByRole('button',{name:'Tìm nhanh (Ctrl+K)'});
 await expect(button).toBeVisible();
 if(phone){const bar=await page.locator('.admin-mobilebar').boundingBox();const box=await button.boundingBox();expect(box.y+box.height).toBeLessThanOrEqual(bar.y+bar.height);expect(box.width).toBeGreaterThanOrEqual(44);}
 await button.click();
 await expect(palette(page)).toBeVisible();
 await expect(input(page)).toBeFocused();
 await fit(page);
});
