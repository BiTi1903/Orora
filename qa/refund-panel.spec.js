import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';

const order={id:'o1',code:'OW_0001B',paymentStatus:'paid',paymentMethod:'bank_transfer',totalAmount:500000,customer:{email:'khach@example.com'},refunds:[],refundedAmount:0};

test('refund panel records a partial refund with a note and blocks amounts above the remaining balance',async({page},testInfo)=>{
 await mount(page,`import ConfirmProvider from '/src/admin/ConfirmDialog.jsx';import Panel from '/src/admin/RefundPanel.jsx';
 function Fixture(){const [o,set]=R.useState(${JSON.stringify(order)});return R.createElement('main',{className:'admin-main'},R.createElement('div',{className:'admin-detail-box'},R.createElement(Panel,{order:o,busy:false,onRefund:async form=>{window.__refund=form;set(v=>({...v,refundedAmount:form.amount,refunds:[{id:form.requestId,amount:form.amount,method:form.method,reference:form.reference,note:form.note,at:Date.now(),actorName:'Chủ shop'}]}));return true;}})));}
 ${render('R.createElement(ConfirmProvider,null,R.createElement(Fixture))')}`);
 await page.getByRole('button',{name:'Hoàn tiền…'}).click();
 const amount=page.getByLabel(/Số tiền hoàn/);
 await expect(amount).toHaveValue('500000');
 await amount.fill('600000');
 await expect(page.getByRole('alert')).toContainText('không vượt 500.000');
 await expect(page.getByRole('button',{name:'Ghi nhận hoàn tiền'})).toBeDisabled();
 await amount.fill('200000');
 await page.getByLabel('Mã giao dịch (nếu có)').fill('FT123');
 await page.getByLabel('Ghi chú lý do').fill('Khách trả 1 sản phẩm');
 await fit(page);
 if([390,1440].includes(page.viewportSize().width))await page.screenshot({path:testInfo.outputPath('refund-form.png'),fullPage:true});
 await page.getByRole('button',{name:'Ghi nhận hoàn tiền'}).click();
 await page.getByRole('dialog').getByRole('button',{name:'Ghi nhận hoàn tiền'}).click();
 await expect.poll(()=>page.evaluate(()=>window.__refund?.amount)).toBe(200000);
 const sent=await page.evaluate(()=>window.__refund);
 expect(sent).toMatchObject({method:'bank_transfer',reference:'FT123',note:'Khách trả 1 sản phẩm',notifyCustomer:true});
 await expect(page.locator('.refund-history')).toContainText('200.000');
 await expect(page.locator('.refund-history')).toContainText('Khách trả 1 sản phẩm');
 await expect(page.getByText('Đã hoàn 200.000 đ / 500.000 đ')).toBeVisible();
});

test('refund amount rejects decimals instead of inflating them, and explains when the order has no total',async({page})=>{
 await mount(page,`import ConfirmProvider from '/src/admin/ConfirmDialog.jsx';import Panel from '/src/admin/RefundPanel.jsx';
 ${render(`R.createElement(ConfirmProvider,null,R.createElement('main',{className:'admin-main'},R.createElement(Panel,{order:${JSON.stringify({...order,totalAmount:6000000})},busy:false,onRefund:async()=>true}),R.createElement(Panel,{order:${JSON.stringify({...order,id:'o2',totalAmount:null})},busy:false,onRefund:async()=>true})))`)}`);
 await expect(page.getByText('Đơn chưa có tổng tiền')).toBeVisible();
 await page.getByRole('button',{name:'Hoàn tiền…'}).click();
 const amount=page.getByLabel(/Số tiền hoàn/);
 await amount.fill('500.000,5');
 await expect(page.getByRole('alert')).toContainText('không dùng phần thập phân');
 await expect(page.getByRole('button',{name:'Ghi nhận hoàn tiền'})).toBeDisabled();
 await amount.fill('500.000');
 await expect(page.getByText('= 500.000 đ · hoàn một phần')).toBeVisible();
 await expect(page.getByRole('button',{name:'Ghi nhận hoàn tiền'})).toBeEnabled();
});
