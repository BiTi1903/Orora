import {test,expect} from '@playwright/test';
import {mount,render,builderPane} from './fixtures';

test('one-click polish previews brand fonts and Vietnamese labels, then saves only the changes',async({page})=>{
 const home={heroButtonText:'Discover',shopButtonText:'Product',heroScrollText:'SCROLL',navLogo:'ORORA',navStyles:{cart:{copy:{label:'Cart'}}},testimonialsStyles:{title:{fontFamily:'"Georgia", serif'},reviewText:{fontFamily:'"Noto Serif", serif',lineHeight:1}}};
 await mount(page,`import Builder from '/src/admin/builder/VisualBuilder.jsx';import ConfirmProvider from '/src/admin/ConfirmDialog.jsx';${render("R.createElement(ConfirmProvider,null,R.createElement('main',{className:'admin-main'},R.createElement(Builder)))")}`,{
  'hooks/useHomeContent.js':'export default function home(){return {loading:false}}',
  'hooks/useProducts.js':'export default function products(){return {products:[],loading:false}}',
  'hooks/useCategories.js':'export default function categories(){return {categories:[]}}',
  'lib/api.js':`export const getProduct=async()=>null;export const getHomeContent=async()=>(${JSON.stringify(home)});export const saveHomeContent=async value=>{window.__saved=value};`,
 });
 await page.getByRole('button',{name:'✨ Chuẩn hóa giao diện'}).click();
 const dialog=page.getByRole('dialog');
 await expect(dialog).toContainText('“Discover” → “Khám phá”');
 await expect(dialog).toContainText('Cormorant Garamond cho tiêu đề, Jost cho nội dung');
 await dialog.getByRole('button',{name:'Áp dụng vào xem trước'}).click();
 await expect(page.getByText(/Đã áp dụng vào xem trước: \d+ vị trí font, 4 nhãn/)).toBeVisible();
 await page.locator('.builder-sections').getByRole('button',{name:/Hero/}).click();
 await builderPane(page,'Xem trước');
 await expect(page.frameLocator('iframe').getByText('Xem sản phẩm',{exact:true}).first()).toBeVisible();
 await builderPane(page,'Chỉnh sửa');
 await page.getByRole('button',{name:'💾 Lưu tất cả',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.__saved)).toBeTruthy();
 const saved=await page.evaluate(()=>window.__saved);
 expect(saved.heroButtonText).toBe('Khám phá');
 expect(saved.shopButtonText).toBe('Xem sản phẩm');
 expect(saved.heroScrollText).toBe('CUỘN');
 expect(saved.navStyles.cart.copy.label).toBe('Giỏ hàng');
 expect(saved.testimonialsStyles.title.fontFamily).toBe('"Cormorant Garamond", serif');
 expect(saved.testimonialsStyles.reviewText).toMatchObject({fontFamily:'"Jost", sans-serif',lineHeight:1.6});
 expect(saved).not.toHaveProperty('navLogo');
});
