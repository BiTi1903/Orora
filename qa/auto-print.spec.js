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
  await expect.poll(()=>page.evaluate(()=>window.claims)).toBe(2);
  await page.getByRole('button',{name:'Dừng tự in'}).click();
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  expect(await page.evaluate(()=>window.claims)).toBe(2);
  expect(await page.evaluate(()=>window.printCalls)).toBe(1);
});
