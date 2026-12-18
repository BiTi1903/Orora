import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';

test('staff checkout rehearsal stays local and never opens the shop',async({page})=>{
  const posts=[];
  await page.route('**/api/**',r=>{posts.push(r.request().url());return r.abort();});
  await mount(page,`import Trial from '/src/admin/PaymentSettings.jsx';${render("R.createElement('main',{className:'admin-shell'},R.createElement(Trial))")}`,{
    'hooks/useHomeContent.js':'export default function home(){return {shopLinks:{checkoutEnabled:false,paymentMethods:["bank_transfer"]},shippingSettings:{enabled:true,defaultFee:0}}}',
    'hooks/useAddressOptions.js':"export default function useAddress(){return {provinces:[{code:'01',name:'Hà Nội'}],wards:[{code:'00001',name:'Phường Hoàn Kiếm'}],loadingProvinces:false,loadingWards:false}}",
  });
  await expect(page.getByText("Web đang đóng nhận đơn")).toBeVisible();
  await page.getByRole('button',{name:'Thử đặt hàng'}).click();
  const dialog=page.getByRole("dialog");
  await dialog.locator('input[name=name]').fill('Khách mẫu');
  await dialog.locator('input[name=phone]').fill('0901234567');
  await dialog.locator('input[name=email]').fill('shop@example.test');
  await dialog.getByRole('combobox',{name:'Tỉnh / Thành phố',exact:true}).click();
  await page.getByRole('option',{name:'Hà Nội'}).click();
  await dialog.getByRole('combobox',{name:'Phường / Xã',exact:true}).click();
  await page.getByRole('option',{name:'Phường Hoàn Kiếm'}).click();
  await dialog.locator('[name=addressDetail]').fill('123 đường thử nghiệm');
  await dialog.locator('#gift-code').fill('DEMO');
  await dialog.locator('#gift-code').press('Enter');
  await expect(dialog.locator('.checkout-gift-saving')).toContainText('349.000');
  await dialog.locator('[name=consent]').check();
  await dialog.locator('button[type=submit]').click();
  await expect(dialog.getByText('Không cần thanh toán')).toBeVisible();
  expect(posts).toEqual([]);
  expect(await page.evaluate(()=>[localStorage,sessionStorage].some(s=>Object.keys(s).some(k=>k.startsWith("orora_checkout_profile"))))).toBe(false);
  await fit(page);
});

test('overview help works separately from opening the report',async({page})=>{
 await mount(page,`import {KpiCard} from '/src/admin/AnalyticsKit.jsx';${render("R.createElement('main',{className:'admin-shell'},R.createElement(KpiCard,{label:'Doanh thu',value:10,help:'Doanh thu thực nhận',onClick:()=>window.opened=true}))")}`);
 const help=page.locator('.admin-info-btn');
 await help.click();
 await expect(page.getByRole('tooltip')).toBeVisible();
 expect(await page.evaluate(()=>window.opened)).toBeFalsy();
 await page.getByRole('button',{name:'Xem thống kê Doanh thu'}).click();
 expect(await page.evaluate(()=>window.opened)).toBe(true);
});

test('zero total has no transfer instructions or bank handoff',async({page})=>{
 await mount(page,`import {OrderSuccessContent} from '/src/components/OrderSuccessView.jsx';${render("R.createElement(OrderSuccessContent,{order:{code:'OW_ZERO',recipient:{name:'Khách thử'},totalAmount:0,paymentMethod:'bank_transfer',paymentStatus:'not_required',productName:'Gel',quantity:1,subtotal:300000,discount:300000,shippingFee:0},home:{},appearance:{bankName:'Bank',bankAccountNumber:'9999999'}})")}`);
 await expect(page.getByText('Không cần thanh toán').first()).toBeVisible();
 await expect(page.locator('.order-bank-card')).toHaveCount(0);
 await expect(page.locator('.order-received')).not.toContainText('9999999');
});
