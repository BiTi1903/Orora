import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';

const order={code:'OW_0001B',requestId:'0b0c0d0e-1111-4222-8333-444455556666',paymentMethod:'bank_transfer',paymentStatus:'unpaid',mailStatus:'awaiting_payment',subtotal:500000,shippingFee:0,totalAmount:500000,recipient:{name:'An',phone:'0901234567'},items:[],productName:'Serum',quantity:1,paymentLinkState:'ready',payos:{orderCode:123456,qrCode:'00020101021238570010A000000727',bin:'970422',accountNumber:'0123456789',accountName:'ORORA',amount:500000,description:'OW0001B',checkoutUrl:'https://pay.example'}};

async function open(page,answer,status="new"){
 const calls=[];
 await page.route('https://api.vietqr.io/**',route=>route.fulfill({status:503,body:''}));
 await page.route('**/api/orders',async route=>{const body=route.request().postDataJSON();calls.push(body.action);if(body.action==='cancelUnpaidOrder')return route.fulfill({json:answer});return route.fulfill({json:{paymentStatus:'unpaid',status,paymentLinkState:'ready'}});});
 await mount(page,`import {OrderSuccessContent} from '/src/components/OrderSuccessView.jsx';
 function Fixture(){const guard=R.useRef(null);const [closed,setClosed]=R.useState(false);return closed?R.createElement('p',null,'Đã đóng'):R.createElement('div',{className:'orora-modal-content'},R.createElement(OrderSuccessContent,{order:${JSON.stringify(order)},home:{},appearance:{unpaidCancelMinutes:30,receiptLeaveFrame:{background:'#eef6ff',buttonRadius:4}},leaveGuardRef:guard,onClose:()=>setClosed(true)}));}
 ${render('R.createElement(Fixture)')}`);
 return calls;
}

test('closing an unpaid transfer asks first; continuing keeps the payment screen and cancelling returns stock',async({page},testInfo)=>{
 const calls=await open(page,{state:'cancelled',message:'Đã hủy đơn.'});
 await expect(page.locator('.order-auto-cancel-note')).toHaveText('Đơn sẽ tự hủy nếu chưa thanh toán sau 30 phút.');
 await page.getByRole('button',{name:'Tiếp tục mua sắm',exact:true}).click();
 const panel=page.getByRole('alertdialog',{name:'Đơn chưa thanh toán'});
 await expect(panel).toBeVisible();
 await expect(panel).toContainText('OW_0001B');
 await expect(panel.getByRole('button',{name:'Tiếp tục thanh toán'})).toBeFocused();
 await expect(panel).toHaveCSS('background-color','rgb(238, 246, 255)');
 await expect(panel.getByRole('button',{name:'Tiếp tục thanh toán'})).toHaveCSS('border-radius','4px');
 await fit(page);
 if([390,1440].includes(page.viewportSize().width))await page.screenshot({path:testInfo.outputPath('leave-panel.png')});
 await panel.getByRole('button',{name:'Tiếp tục thanh toán'}).click();
 await expect(panel).toHaveCount(0);
 await page.getByRole('button',{name:'Tiếp tục mua sắm',exact:true}).click();
 await page.getByRole('alertdialog').getByRole('button',{name:'Hủy đơn này'}).click();
 await expect(page.getByRole('status').filter({hasText:'Đã hủy đơn'})).toBeVisible();
 expect(calls).toContain('cancelUnpaidOrder');
 await expect(page.locator('.order-bank-card')).toHaveCount(0);
 await page.getByRole('button',{name:'Tiếp tục mua sắm',exact:true}).click();
 await expect(page.getByText('Đã đóng')).toBeVisible();
});

test('cancelling an order PayOS already received keeps it as paid',async({page})=>{
 const calls=await open(page,{state:'paid',paymentStatus:'paid'});
 await page.getByRole('button',{name:'Tiếp tục mua sắm',exact:true}).click();
 await page.getByRole('alertdialog').getByRole('button',{name:'Hủy đơn này'}).click();
 await expect(page.getByText('✓ Đã nhận thanh toán thành công!')).toBeVisible();
 await expect(page.getByRole('alertdialog')).toHaveCount(0);
 await page.getByRole('button',{name:'Tiếp tục mua sắm',exact:true}).click();
 await expect(page.getByText('Đã đóng')).toBeVisible();
 expect(calls.filter(a=>a==='cancelUnpaidOrder')).toHaveLength(1);
});

test('the reminder offers only continue and cancel, and continue keeps the order',async({page})=>{
 const calls=await open(page,{state:'cancelled'});
 await page.getByRole('button',{name:'Tiếp tục mua sắm',exact:true}).click();
 const panel=page.getByRole('alertdialog');
 await expect(panel.getByRole('button')).toHaveCount(2);
 await panel.getByRole('button',{name:'Tiếp tục thanh toán'}).click();
 await expect(page.getByRole('alertdialog')).toHaveCount(0);
 await expect(page.getByText('Đã đóng')).toHaveCount(0);
 expect(calls).not.toContain('cancelUnpaidOrder');
});

test('tracking opens separately while a transfer is pending',async({page})=>{
  const calls=await open(page,{});
  const link=page.locator('.order-tracking-link');
  await expect(link).toHaveAttribute('target','_blank');
  await expect(link).toHaveAttribute('href','/tra-cuu-don-hang?code=OW_0001B');
  const popup=page.waitForEvent('popup');
  await link.click();
  await (await popup).close();
  await expect(page.locator('.order-auto-cancel-note')).toBeVisible();
  expect(calls).not.toContain('cancelUnpaidOrder');
});

test('returning to the receipt after server cancellation removes payment instructions',async({page})=>{
 await open(page,{},'cancelled');
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await expect(page.getByRole('status').filter({hasText:'Đã hủy đơn'})).toBeVisible();
 await expect(page.locator('.order-bank-card')).toHaveCount(0);
});

test('a partial transfer is not a successful payment',async({page})=>{
 await open(page,{state:'underpaid',paymentStatus:'unpaid'});
 await page.getByRole('button',{name:'Tiếp tục mua sắm',exact:true}).click();
 await page.locator('.order-leave-cancel').click();
 await expect(page.getByRole('status').filter({hasText:'chưa đủ'})).toBeVisible();
 await expect(page.locator('.order-paid-confirmed, .order-vietqr')).toHaveCount(0);
});
