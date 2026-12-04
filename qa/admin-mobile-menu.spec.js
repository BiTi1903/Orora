import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';

// Điện thoại: thanh trên 56px (☰, ORORA, chuông đơn chờ); ☰ mở ngăn kéo đè lên nội dung, có nền mờ.
async function admin(page){
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 const modules={
  'lib/firebaseAuth.js':'export const auth={};export function onAuthStateChanged(auth,callback){callback({uid:"mobile-admin",email:"admin@example.test"});return ()=>{}}export function signOut(){}',
  'lib/api.js':'export const getProducts=async()=>[];export const getHomeContent=async()=>({});export const explainError=e=>e.message;',
  'admin/useOrderNotifications.js':'export default function notifications(){return {snapshot:{pendingCount:7},refresh(){},dismiss(){}}}',
  'admin/newsletter-api.js':'export const newsletterRequest=async()=>({});',
  'admin/order-api.js':'export const orderRequest=async()=>({ok:true,orders:[],permissions:{orders:true,newsletter:true,full:true}});',
  'admin/OrdersAdmin.jsx':'import {R} from "/qa/runtime.js";export default function Orders(props){return R.createElement("section",null,R.createElement("h1",null,"Đơn hàng"),R.createElement("p",{"data-testid":"pending"},JSON.stringify(props.pendingRequest||null)))}',
  'admin/Dashboard.jsx':'import {R} from "/qa/runtime.js";export default function Dash(){return R.createElement("section",null,R.createElement("h1",null,"Tổng quan"),R.createElement("div",{style:{height:"2000px"}},"Nội dung dài"))}',
 };
 await mount(page,`import Admin from '/src/admin/AdminApp.jsx';${render('R.createElement(Admin)')}`,modules);
 return errors;
}

test('phone admin shows a 56px top bar and a sliding drawer with group titles over a dimmed page',async({page},testInfo)=>{
 test.skip(page.viewportSize().width>800,'Chỉ dành cho điện thoại');
 const errors=await admin(page);
 const bar=page.locator('.admin-mobilebar');
 const open=page.getByRole('button',{name:'Mở menu',exact:true});
 await expect(bar).toBeVisible();
 expect((await bar.boundingBox()).height).toBe(56);
 await expect(bar).toContainText('ORORA');
 const bell=page.getByRole('button',{name:'7 đơn chờ xác nhận, mở Đơn hàng'});
 await expect(bell).toContainText('7');
 // Menu đóng sẵn: nội dung hiện ngay, mục menu không bấm nhầm được.
 const drawer=page.getByRole('dialog',{name:'Menu quản trị'});
 await expect(drawer).toHaveCount(0);
 await expect(page.locator('#admin-menu').getByRole('button',{name:'Đơn hàng',exact:true})).toBeHidden();
 // Thanh trên luôn ở đỉnh khi cuộn.
 await expect(page.getByRole('heading',{name:'Tổng quan',level:1})).toBeVisible();await page.mouse.move(200,500);await page.mouse.wheel(0,900);await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(300);
 expect((await bar.boundingBox()).y).toBe(0);
 await open.click();
 await expect(drawer).toBeVisible();
 await expect(page.locator('.admin-drawer-backdrop')).toHaveCSS('opacity','1');
 await expect(drawer.getByRole('button',{name:'Đóng menu'})).toBeFocused();
 await expect(drawer.getByText('Bán hàng',{exact:true})).toBeVisible();
 await expect(drawer.locator('.admin-nav-title').filter({hasText:/^Khách hàng$/})).toBeVisible();
 await expect(page.locator('.admin-main')).toHaveAttribute('aria-hidden','true');
 expect(await page.evaluate(()=>getComputedStyle(document.documentElement).overflow)).toBe('hidden');
 const box=await drawer.boundingBox();expect(box.x).toBe(0);expect(box.width).toBeLessThanOrEqual(320);
 await page.screenshot({path:testInfo.outputPath('drawer.png')});
 // Esc đóng và trả focus về nút ☰.
 await page.keyboard.press('Escape');
 await expect(drawer).toHaveCount(0);
 await expect(open).toBeFocused();
 // Bấm nền mờ cũng đóng.
 await open.click();await expect(drawer).toBeVisible();
 await page.mouse.click(page.viewportSize().width-20,400);
 await expect(drawer).toHaveCount(0);
 // Chọn mục: mở trang và tự đóng menu.
 await open.click();
 await drawer.getByRole('button',{name:'Đơn hàng',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Đơn hàng',level:1})).toBeVisible();
 await expect(drawer).toHaveCount(0);
 await expect(page.locator('.admin-main')).not.toHaveAttribute('aria-hidden','true');
 // Chuông mở danh sách đơn đang chờ xác nhận.
 await page.getByRole('button',{name:'Tổng quan',exact:true,includeHidden:true}).evaluate(el=>el.click());
 await expect(page.getByRole('heading',{name:'Tổng quan',level:1})).toBeVisible();
 await bell.click();
 await expect(page.getByTestId('pending')).toHaveText('{"allStatuses":false}');
 await fit(page);
 expect(errors).toEqual([]);
});

test('desktop admin keeps the side menu and hides the phone top bar',async({page})=>{
 test.skip(page.viewportSize().width<=800,'Chỉ dành cho máy tính');
 await admin(page);
 await expect(page.locator('.admin-mobilebar')).toBeHidden();
 await expect(page.getByRole('button',{name:'Mở menu',exact:true})).toHaveCount(0);
 await expect(page.locator('#admin-menu').getByRole('button',{name:'Đơn hàng',exact:true})).toBeVisible();
 await expect(page.locator('.admin-main')).not.toHaveAttribute('aria-hidden','true');
});
