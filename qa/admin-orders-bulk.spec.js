import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';

// Đơn hàng: tích chọn nhiều đơn để xác nhận / chuyển Đang giao hàng loạt và in phiếu giao hàng.
const order=(id,code,status,extra={})=>({id,code,status,createdAt:1796000000000-Number(id.slice(1))*60000,customer:{name:`Khách ${code}`,phone:'0900000001',email:`${id}@example.test`,address:'Số 1 Đường A, Phường B, TP.HCM',note:''},items:[{name:'Gel',variantLabel:'50 ml',quantity:2,priceText:'250000'}],product:{name:'Gel',variantLabel:'50 ml',priceText:'250000'},quantity:2,subtotal:500000,shippingFee:30000,totalAmount:530000,paymentMethod:'cod',paymentStatus:'unpaid',confirmationMail:{state:'accepted'},...extra});
const ORDERS=[order('o1','OW_A1','new'),order('o2','OW_A2','new',{trackingCode:'GHN1'}),order('o3','OW_A3','confirmed'),order('o4','OW_A4','shipping',{paymentStatus:'paid',gift:{wrap:true,message:'Chúc mừng sinh nhật'},customer:{name:'Khách OW_A4',phone:'0900000004',email:'',address:'Số 4 Đường D',note:'Giao giờ hành chính'}})];
const mocks={
 'admin/order-api.js':`const orders=${JSON.stringify(ORDERS)};export const MAIL_STATES={accepted:'Đã gửi đi'};
  export async function orderRequest(body,params={}){
   if(params.q==='nguyen anh')return params.cursor==='o200'
    ? {orders:[{...orders[0],id:'o201',code:'OW_OLD',customer:{...orders[0].customer,name:'Nguyễn Ánh'}}],scanned:1,nextCursor:null}
    : {orders:[],scanned:200,nextCursor:'o200'};
   if(!body)return params.id?{order:orders.find(o=>o.id===params.id),mails:[],activities:[]}:{orders,nextCursor:null};
   (window.__posts||=[]).push(body);await new Promise(r=>setTimeout(r,40));
   if(body.id==='o2'&&body.status==='shipping')throw new Error('Kho không đủ hàng');
   return {message:'Đã cập nhật trạng thái đơn hàng.',mailState:body.status==='shipping'?'accepted':null};
  }`,
 'admin/packing-slip-api.js':`export const getPackingSlipSettings=async()=>({title:'PHIẾU GIAO HÀNG',senderName:'Kho Test',senderPhone:'0911111111',senderAddress:'Kho số 9',footer:'Cảm ơn bạn đã mua hàng',paper:'A6',showPrices:true,showCustomerNote:true,showGift:true,showInternalNote:false,titleStyle:{color:'#123456'},bodyStyle:{fontSize:15}});export const savePackingSlipSettings=async v=>v;`,
 'lib/api.js':'export const getHomeContent=async()=>({});export const saveHomeContent=async()=>{};export const explainError=e=>e.message;export const getProducts=async()=>[];',
};
const app=`import ConfirmProvider from '/src/admin/ConfirmDialog.jsx';import Orders from '/src/admin/OrdersAdmin.jsx';${render("R.createElement(ConfirmProvider,null,R.createElement('main',{className:'admin-main'},R.createElement(Orders)))")}`;

test('picking several orders confirms or ships them one by one and reports the order that failed',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await mount(page,app,mocks);
 const bar=page.getByRole('region',{name:'Thao tác với đơn đã chọn'});
 await expect(page.getByRole('checkbox',{name:'Chọn đơn OW_A1'})).toBeVisible();
 await expect(bar).toHaveCount(0);
 await page.getByRole('checkbox',{name:'Chọn tất cả đơn trên trang này'}).check();
 await expect(bar).toContainText('Đã chọn 4 đơn');
 await expect(bar.getByRole('button',{name:'Xác nhận đơn (2)'})).toBeEnabled();
 await expect(bar.getByRole('button',{name:'Chuyển Đang giao (3)'})).toBeEnabled();
 await fit(page);
 // Xác nhận: chỉ 2 đơn Chờ xác nhận, đơn khác bỏ qua; không gửi thư.
 await bar.getByRole('button',{name:'Xác nhận đơn (2)'}).click();
 const dialog=page.getByRole('dialog',{name:'Xác nhận nhiều đơn'});
 await expect(dialog).toContainText('Bước này không gửi email cho khách. 2 đơn đã chọn không ở trạng thái phù hợp sẽ được bỏ qua.');
 await dialog.getByRole('button',{name:'Xác nhận 2 đơn'}).click();
 await expect(page.getByRole('status')).toHaveText('Đã xác nhận 2/2 đơn.');
 expect(await page.evaluate(()=>window.__posts)).toEqual([{id:'o1',status:'confirmed'},{id:'o2',status:'confirmed'}]);
 await expect(bar).toHaveCount(0);
 // Chuyển Đang giao: cảnh báo đơn chưa có mã vận đơn, đơn lỗi vẫn được chọn để làm lại.
 for(const code of ['OW_A1','OW_A2','OW_A3'])await page.getByRole('checkbox',{name:`Chọn đơn ${code}`}).check();
 await expect(page.getByRole('checkbox',{name:'Chọn tất cả đơn trên trang này'})).toHaveJSProperty('indeterminate',true);
 await bar.getByRole('button',{name:'Chuyển Đang giao (3)'}).click();
 const ship=page.getByRole('dialog',{name:'Chuyển nhiều đơn sang Đang giao'});
 await expect(ship).toContainText('gửi email báo đang giao cho 3 khách');
 await expect(ship).toContainText('2 đơn chưa có mã vận đơn');
 await ship.getByRole('button',{name:'Chuyển 3 đơn'}).click();
 await expect(page.getByRole('status')).toHaveText('Đã chuyển sang Đang giao 2/3 đơn. Chưa xử lý được (vẫn đang chọn): OW_A2: Kho không đủ hàng');
 await expect(page.getByRole('checkbox',{name:'Chọn đơn OW_A2'})).toBeChecked();
 await expect(page.getByRole('checkbox',{name:'Chọn đơn OW_A1'})).not.toBeChecked();
 await expect(bar).toContainText('Đã chọn 1 đơn');
 await expect(page.locator('tr',{hasText:'OW_A1'}).locator('.order-state-badge')).toHaveText('Đang giao');
 await expect(page.locator('tr',{hasText:'OW_A2'}).locator('.order-state-badge')).toHaveText('Đã xác nhận');
 expect(errors).toEqual([]);
});

test('print packing slips prints one page per picked order with the saved sender and style',async({page})=>{
 await page.addInitScript(()=>{window.print=()=>{window.__printed=(window.__printed||0)+1;window.__printClass=document.documentElement.classList.contains('is-printing-slips');};});
 await mount(page,app,mocks);
 await page.getByRole('checkbox',{name:'Chọn đơn OW_A4'}).check();
 await page.getByRole('checkbox',{name:'Chọn đơn OW_A1'}).check();
 await page.getByRole('region',{name:'Thao tác với đơn đã chọn'}).getByRole('button',{name:'In phiếu giao hàng (2)'}).click();
 await expect.poll(()=>page.evaluate(()=>window.__printed)).toBe(1);
 expect(await page.evaluate(()=>window.__printClass)).toBe(true);
 const slips=page.locator('.packing-slip-print .packing-slip');
 await expect(slips).toHaveCount(2);
 await expect(slips.first()).toContainText('OW_A1');
 await expect(slips.first()).toContainText('Kho Test');
 await expect(slips.first()).toContainText('Thu hộ (COD): 530.000');
 await expect(slips.nth(1)).toContainText('Đã thanh toán — không thu tiền');
 await expect(slips.nth(1)).toContainText('“Chúc mừng sinh nhật”');
 await expect(slips.nth(1)).toContainText('Giao giờ hành chính');
 expect(await page.locator('.packing-slip-print style').evaluate(el=>el.textContent)).toContain('size: A6');
 await expect(slips.first().locator('.packing-slip-title')).toHaveCSS('color','rgb(18, 52, 86)');
 await expect(slips.first().locator('.packing-slip-body')).toHaveCSS('font-size','15px');
 // Màn hình vẫn là danh sách đơn; phiếu chỉ hiện khi in.
 await expect(page.locator('.packing-slip-print')).toBeHidden();
 await page.emulateMedia({media:'print'});
 await expect(slips.first()).toBeVisible();
 await expect(page.locator('#root')).toBeHidden();
 await page.emulateMedia({media:'screen'});
 await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
 await expect(page.locator('.packing-slip-print')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.classList.contains('is-printing-slips'))).toBe(false);
});

test('packing slip settings edit content and print style with a live preview and save them',async({page},testInfo)=>{
 await mount(page,`import ConfirmProvider from '/src/admin/ConfirmDialog.jsx';import Slip from '/src/admin/PackingSlipSettings.jsx';${render("R.createElement(ConfirmProvider,null,R.createElement('main',{className:'admin-main'},R.createElement(Slip)))")}`,{
  'admin/packing-slip-api.js':`export const getPackingSlipSettings=async()=>({title:'PHIẾU GIAO HÀNG',senderName:'ORORA',senderPhone:'',senderAddress:'',footer:'Cảm ơn bạn đã mua hàng tại ORORA.',paper:'A5',showPrices:true,showCustomerNote:true,showGift:true,showInternalNote:false,titleStyle:{},bodyStyle:{}});export const savePackingSlipSettings=async v=>{(window.__saved||=[]).push(JSON.parse(JSON.stringify(v)));const {updatedAt,...rest}=v;void updatedAt;return rest;};`,
 });
 const preview=page.getByRole('region',{name:'Xem trước phiếu giao hàng'});
 const save=page.getByRole('button',{name:'Lưu phiếu giao hàng'});
 await expect(preview).toContainText('OW_MAU01');
 await expect(save).toBeDisabled();
 await page.getByLabel('SĐT người gửi').fill('0911 222 333');
 await page.getByLabel('Lời nhắn cuối phiếu').fill('Quay video khi mở hàng giúp shop nhé');
 await page.getByLabel('In giá sản phẩm và tổng tiền').uncheck();
 await page.getByLabel('Khổ giấy').selectOption('label');
 await expect(preview).toContainText('ĐT: 0911 222 333');
 await expect(preview).toContainText('Quay video khi mở hàng giúp shop nhé');
 await expect(preview.locator('.packing-slip-totals')).toHaveCount(0);
 await expect(preview.locator('.packing-slip-paper')).toHaveAttribute('data-paper','label');
 await page.getByText('Kiểu chữ và màu sắc',{exact:true}).click();
 const title=page.getByRole('group',{name:'Tiêu đề phiếu'});
 await title.getByLabel('Cỡ chữ khi in (px)').fill('26');
 await expect(title.getByLabel('Cỡ chữ điện thoại (px)')).toHaveCount(0);
 await title.getByLabel('Căn chữ').selectOption('left');
 await expect(preview.locator('.packing-slip-title')).toHaveCSS('font-size','26px');
 await expect(preview.locator('.packing-slip-title')).toHaveCSS('text-align','left');
 await page.evaluate(()=>{ window.print=()=>{ window.__samplePrint = document.querySelector('.packing-slip-print').textContent; }; });
 await page.getByRole('button',{name:'In thử phiếu mẫu'}).click();
 await expect.poll(()=>page.evaluate(()=>window.__samplePrint)).toContain('OW_MAU01');
 await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
 await expect(page.locator('.packing-slip-print')).toHaveCount(0);
 await testInfo.attach('packing-slip-settings',{body:await page.screenshot({fullPage:true}),contentType:'image/png'});
 await save.click();
 await expect(page.getByRole('status')).toHaveText('Đã lưu cài đặt phiếu giao hàng.');
 const saved=await page.evaluate(()=>window.__saved.at(-1));
 expect(saved).toMatchObject({senderPhone:'0911 222 333',footer:'Quay video khi mở hàng giúp shop nhé',showPrices:false,paper:'label',titleStyle:{fontSize:26,textAlign:'left'}});
 await expect(save).toBeDisabled();
 await fit(page);
});

test('order search can continue after an empty page and clears its scope on edit',async({page})=>{
 await mount(page,app,mocks);
 const input=page.locator('#order-search');
 await input.fill('nguyen anh');
 await input.press('Enter');
 const more=page.getByRole('button',{name:'Tìm tiếp trong đơn cũ hơn'});
 await expect(page.locator('.order-search-scope')).toContainText('Đã kiểm tra 200 đơn');
 await more.click();
 await expect(page.locator('.order-search-scope')).toContainText('Đã kiểm tra 201 đơn');
 await expect(more).toHaveCount(0);
 await expect(page.getByRole('checkbox',{name:'Chọn đơn OW_OLD'})).toBeVisible();
 await input.fill('khach');
 await expect(page.locator('.order-search-scope')).toHaveCount(0);
 await fit(page);
});
