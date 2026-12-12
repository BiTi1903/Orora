import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';

// Form đặt hàng báo rõ khi đơn đạt ngưỡng miễn phí vận chuyển; chữ và màu chỉnh trong Admin, xem trước đổi theo.
test('checkout tells the shopper the order ships free and the wording is editable in Admin',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await mount(page,`import {OrderFormBuilderSettings} from '/src/admin/builder/FormBuilderPanels.jsx';import Preview from '/src/components/OrderFormPreview.jsx';function Fixture(){const [productDetail,setDetail]=R.useState({});return R.createElement(R.Fragment,null,R.createElement('aside',null,R.createElement(OrderFormBuilderSettings,{selected:'ofSummary',productDetail,onChange:patch=>setDetail(value=>({...value,...patch}))})),R.createElement(Preview,{appearance:productDetail.purchaseOptions||{}}))};${render('R.createElement(Fixture)')}`,{
  'hooks/useHomeContent.js':'export default ()=>({shippingSettings:{enabled:true,freeAbove:400000,defaultFee:25000,provinces:{}}})',
 });
 const banner=page.locator('.checkout-free-ship');
 await expect(banner).toHaveText('Miễn phí giao hàng cho đơn trên 400.000 đ tại khu vực hỗ trợ');
 // Màu và khung dòng báo khi chưa đạt ngưỡng chỉnh được trong Admin.
 await page.getByLabel('Màu nền khi chưa đạt ngưỡng',{exact:true}).fill('#123456');
 await expect(banner).toHaveCSS('background-color','rgb(18, 52, 86)');
 await page.getByLabel('Bo góc khung dòng báo (px)',{exact:true}).fill('4');
 await expect(banner).toHaveCSS('border-top-left-radius','4px');
 await page.getByRole('combobox',{name:'Giao hàng',exact:true}).selectOption('free');
 await expect(banner).toHaveText('🎉 Đơn của bạn được miễn phí vận chuyển');
 await expect(banner).toHaveClass(/is-reached/);
 await page.getByLabel('Vạch màu bên trái khi đã miễn phí (px, 0 = ẩn)',{exact:true}).fill('6');
 await expect(banner).toHaveCSS('border-left-width','6px');
 const fee=page.locator('.order-summary').filter({hasText:'Phí giao hàng'});
 await expect(fee.locator('s')).toHaveText('25.000 đ');
 await expect(fee).toContainText('Miễn phí');
 await expect(page.locator('.checkout-total')).toContainText('349.000 đ');
 // Kiểu chữ dòng báo: mặc định Noto Serif 14px, Admin đổi cỡ thì xem trước đổi theo.
 await expect(banner).toHaveCSS('font-size','14px');
 expect(await banner.evaluate(el=>getComputedStyle(el).fontFamily)).toContain('Noto Serif');
 const typo=page.locator('.builder-setting-group',{has:page.getByText('Kiểu chữ dòng báo miễn phí vận chuyển',{exact:true})}).last();
 await expect(typo.getByLabel('Font',{exact:true})).toHaveValue('Noto Serif');
 await typo.getByLabel('Cỡ chữ máy tính',{exact:true}).fill('17');
 await expect(banner).toHaveCSS('font-size','17px');
 await page.getByLabel('Chữ khi đơn đã được miễn phí vận chuyển',{exact:true}).fill('Đơn này được freeship');
 await page.getByLabel('Chữ ở dòng phí giao khi được miễn phí',{exact:true}).fill('0 đồng');
 await expect(banner).toHaveText('Đơn này được freeship');
 await expect(fee).toContainText('0 đồng');
 await page.getByLabel('Chữ khi đơn đã được miễn phí vận chuyển',{exact:true}).fill('');
 await expect(banner).toHaveCount(0);
 await fit(page);expect(errors).toEqual([]);
});
