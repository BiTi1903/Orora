import { test, expect } from '@playwright/test';
import { mount, render, fit } from './fixtures';

test('auto print is opt-in, prints a batch with the saved template and waits for the dialog to close', async ({page}) => {
  await page.addInitScript(() => {
    window.printCalls = 0;
    window.print = () => { window.printCalls++; };
    window.claims = 0;
  });
  await mount(page, `import AutoPrint from '/src/admin/AutoPrint.jsx';
    import '/src/styles/admin.css';
    function Fixture() {
      const [settings,setSettings] = R.useState(true);
      return R.createElement('main',{className:'admin-main'},
        R.createElement('button',{onClick:()=>setSettings(false)}, 'Đổi mục'),
        R.createElement(AutoPrint,{showSettings:settings}));
    }
    ${render('R.createElement(R.StrictMode,null,R.createElement(Fixture))')}`, {
    'admin/order-api.js':`export async function orderRequest(body) {
      if(body.action==='confirmPackingSlips') return {ok:true};
      if(body.action==='startSlipPrinting') return {since:123};
      if(body.action!=='claimPackingSlips' || body.since!==123) throw Error('invalid');
      const first=++window.claims===1;
      return {orders:first?['A1','B2'].map(id=>({id,code:id,customer:{name:'Tên mẫu'},paymentMethod:'cod',totalAmount:120000})):[],
        settings:{paper:'label',senderName:'Kho mẫu',title:'Giao hàng',bodyStyle:{},titleStyle:{}}};
    }`,
  });
  const enable = page.getByRole('button',{name:'Bật tự in tại máy này'});
  await expect(enable).toBeVisible();
  await fit(page);
  expect(await page.evaluate(()=>window.claims)).toBe(0);
  await enable.click();
  await expect.poll(()=>page.evaluate(()=>window.printCalls)).toBe(1);
  await expect(page.locator('.packing-slip-print .packing-slip')).toHaveCount(2);
  await expect(page.locator('.packing-slip-print')).toContainText('Kho mẫu');
  expect(await page.locator('.packing-slip-print style').textContent()).toContain('100mm 150mm');
  await page.getByText('Đổi mục').click();
  await expect(page.getByText(/Lệnh in gần nhất/)).toContainText('A1, B2');
  expect(await page.evaluate(()=>window.claims)).toBe(1);
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  await expect(page.locator('.packing-slip-print')).toHaveCount(0);
  expect(await page.evaluate(()=>window.claims)).toBe(1);
  await page.getByRole('button',{name:'Đã in đủ'}).click();
  await expect.poll(()=>page.evaluate(()=>window.claims)).toBe(2);
  await page.getByRole('button',{name:'Dừng tự in'}).click();
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  expect(await page.evaluate(()=>window.claims)).toBe(2);
  expect(await page.evaluate(()=>window.printCalls)).toBe(1);
});

test('six items and COD stay on the same 100 × 150 mm label', async ({page},testInfo) => {
  test.skip(page.viewportSize().width!==1440,'PDF layout is independent of viewport');
  await page.addInitScript(()=>{ window.print=()=>{}; });
  await mount(page,`import SlipPrinter from '/src/admin/SlipPrinter.jsx';
    import {normalizePackingSlip} from '/src/lib/packing-slip.js';
    const order = {id:'1',code:'OW_1024C',createdAt:1750000000000,
      customer:{name:'Nguyễn Minh Anh',phone:'0900000000',address:'123 Nguyễn Huệ, Phường Sài Gòn, Thành phố Hồ Chí Minh',note:'Gọi trước khi giao'},
      paymentMethod:'cod',subtotal:600000,discount:20000,totalAmount:610000,shippingFee:30000,
      items:Array.from({length:6},(_,i)=>({name:'Gel dưỡng da dịu nhẹ ORORA '+(i+1), quantity:1, priceText:'100000'}))};
    const job={orders:[order],settings:normalizePackingSlip({paper:'label',senderName:'ORORA',senderAddress:'Kho 01, TP Hồ Chí Minh'})};
    ${render("R.createElement(SlipPrinter,{job,onFinish:()=>{}})")}`);
  await expect(page.locator('html')).toHaveClass(/is-printing-slips/);
  await page.emulateMedia({media:'print'});
  await expect(page.locator('.packing-slip-collect')).toContainText('OW_1024C · Thu hộ (COD): 610.000 đ');
  const pdf=await page.pdf({path:testInfo.outputPath('label.pdf'),preferCSSPageSize:true});
  expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
});
