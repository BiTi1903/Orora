import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';

// Phí mặc định cho tỉnh/thành còn lại: nhập một lần, tỉnh nào khác giá mới nhập riêng.
const mocks=saved=>({
 'lib/api.js':`export const getHomeContent=async()=>(${JSON.stringify({shippingSettings:saved})});export const saveHomeContent=async patch=>{(window.__saved||=[]).push(patch);};`,
 'hooks/useAddressOptions.js':`export default function useAddressOptions(){return {provinces:[{code:'79',name:'Thành phố Hồ Chí Minh'},{code:'01',name:'Thành phố Hà Nội'}],wards:[],loadingProvinces:false,loadingWards:false,error:''}}`,
 'lib/address-api.js':`export const getAddressOptions=async()=>[];`,
});
const app=`import Shipping from '/src/admin/ShippingAdmin.jsx';${render("R.createElement('main',{className:'admin-main'},R.createElement(Shipping))")}`;

test('a default fee lets shipping turn on without entering every province and shows where it applies',async({page})=>{
 await mount(page,app,mocks({enabled:false,provinces:{'79':{fee:20000}}}));
 const fee=page.getByLabel('Phí mặc định cho các tỉnh/thành còn lại (đ)',{exact:true});
 await expect(fee).toHaveValue('');
 await page.getByLabel('Tự tính phí ship khi khách đặt hàng').check();
 await fee.fill('-5');await page.getByRole('button',{name:'Lưu cài đặt tính ship'}).click();
 await expect(page.getByRole('status')).toHaveText('Nhập phí mặc định là số nguyên không âm, hoặc để trống.');
 await fee.fill('30000');await page.getByRole('button',{name:'Lưu cài đặt tính ship'}).click();
 await expect(page.getByRole('status')).toHaveText('Đã lưu cài đặt tính phí ship.');
 expect(await page.evaluate(()=>window.__saved.at(-1))).toEqual({shippingSettings:{enabled:true,freeAbove:400000,defaultFee:30000}});
 const table=page.locator('.shipping-saved-fees');
 await expect(table.locator('tbody tr').first()).toContainText('Các tỉnh/thành còn lại');
 await expect(table.locator('tbody tr').first()).toContainText('30.000');
 await expect(table.locator('tbody tr').nth(1)).toContainText('20.000');
 await fit(page);
});

test('without a default fee shipping still needs at least one saved tariff before it turns on',async({page})=>{
 await mount(page,app,mocks({enabled:false,provinces:{}}));
 await page.getByLabel('Tự tính phí ship khi khách đặt hàng').check();
 await page.getByRole('button',{name:'Lưu cài đặt tính ship'}).click();
 await expect(page.getByRole('status')).toHaveText('Nhập phí mặc định hoặc lưu ít nhất một mức phí trước khi bật tính ship.');
 expect(await page.evaluate(()=>window.__saved)).toBeUndefined();
});
