import {test,expect} from '@playwright/test';
import {mount,render,reveal,builderPane,expandSections} from './fixtures';
const mocks={
 'hooks/useHomeContent.js':'export default function home(){return {loading:false}}',
 'hooks/useProducts.js':'export default function products(){return {products:[],loading:false}}',
 'hooks/useCategories.js':'export default function categories(){return {categories:[]}}',
 'lib/api.js':'export const getProducts=async()=>[];export const explainError=e=>e.message;export const getProduct=async()=>null;export const getHomeContent=async()=>({navLogo:"ORORA"});export const saveHomeContent=async value=>{window.__saved=value};',
};
async function editor(page){
 await mount(page,`import Editor from '/src/admin/HomeAdmin.jsx';function Fixture(){return R.createElement('main',{className:'admin-main'},R.createElement(Editor,{workspace:'home',storeSection:'links',storeVersion:0}))};${render('R.createElement(Fixture)')}`,mocks);
 await expect(page.locator('.visual-builder')).toBeVisible();
}
const preview=page=>page.locator('iframe').count().then(n=>n?page.frameLocator('iframe').first():page);

test('policy commitments keep typed content, and page headings and frame are editable',async({page})=>{
 await editor(page);
 await expandSections(page);await page.locator('.builder-section-item').filter({hasText:'Cam kết & chính sách'}).click();
 await builderPane(page,'Chỉnh sửa');
 const name=page.getByLabel('Tên cam kết 1',{exact:true});await reveal(name);
 await name.fill('FREESHIP');
 const auto=page.getByRole('switch',{name:'Tự lấy nội dung theo Cài đặt phí giao hàng'}).first();
 await expect(auto).toBeChecked();
 await auto.uncheck();
 await page.getByLabel('Nội dung cam kết 1',{exact:true}).fill('Miễn phí giao cho đơn từ 499.000đ');
 const title=page.getByLabel('Tiêu đề trang',{exact:true});await reveal(title);
 await title.fill('Chính sách mua hàng ORORA');
 await builderPane(page,'Xem trước');
 const view=await preview(page);
 await expect(view.getByRole('heading',{name:'Chính sách mua hàng ORORA'})).toBeVisible();
 await expect(view.getByText('Miễn phí giao cho đơn từ 499.000đ').first()).toBeVisible();
 await builderPane(page,'Chỉnh sửa');
 await page.getByRole('button',{name:'💾 Lưu tất cả',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.__saved?.productPolicies?.[0])).toMatchObject({title:'FREESHIP',content:'Miễn phí giao cho đơn từ 499.000đ',autoText:false});
 await expect.poll(()=>page.evaluate(()=>window.__saved?.policyPageContent?.heading)).toBe('Chính sách mua hàng ORORA');
});

test('policy page reads saved copy, styles and frame',async({page})=>{
 const home={productPolicies:[{id:'s',kind:'shipping',title:'FREESHIP',content:'Tự viết',autoText:false,enabled:true}],policyPageContent:{heading:'Tiêu đề mới',eyebrow:'',qrNote:'',styles:{heading:{color:'#123456'}},frame:{radius:4,background:'#fafafa'}}};
 await mount(page,`import Page from '/src/components/PolicyPage.jsx';${render(`R.createElement(Page,{preview:${JSON.stringify(home)}})`)}`,{'hooks/useHomeContent.js':'export default function home(){return {}}'});
 await expect(page.getByRole('heading',{name:'Tiêu đề mới'})).toHaveCSS('color','rgb(18, 52, 86)');
 await expect(page.getByText('Tự viết')).toBeVisible();
 await expect(page.getByText('ORORA · CHÍNH SÁCH & BẢO MẬT')).toHaveCount(0);
 await expect(page.getByText('Mã QR chuyển khoản được tạo')).toHaveCount(0);
 await expect(page.locator('.policy-card').first()).toHaveCSS('border-top-left-radius','4px');
});

test('receipt asks COD orders to confirm and bank-transfer orders to contact',async({page})=>{
 const order=pay=>({code:'OW_TEST',productName:'SP',quantity:1,subtotal:100000,shippingFee:20000,totalAmount:120000,paymentMethod:pay,recipient:{name:'A',phone:'0900000000',address:'Địa chỉ thử nghiệm'}});
 await mount(page,`import '/src/styles/checkout.css';import Actions from '/src/components/OrderReceiptActions.jsx';${render(`R.createElement('div',null,R.createElement('section',{'aria-label':'cod'},R.createElement(Actions,{order:${JSON.stringify(order('cod'))},home:{footerPhone:'0900000000'}})),R.createElement('section',{'aria-label':'ck'},R.createElement(Actions,{order:${JSON.stringify(order('bank_transfer'))},home:{footerPhone:'0900000000'},appearance:{receiptContactHintTransfer:'Hỗ trợ riêng'}})))`)}`);
 const cod=page.getByRole('region',{name:'cod'}),ck=page.getByRole('region',{name:'ck'});
 await expect(cod.getByText('Xác nhận đơn nhanh')).toBeVisible();
 await expect(cod.getByRole('link',{name:'Xác nhận qua Zalo'})).toBeVisible();
 await expect(ck.getByText('Liên hệ ORORA')).toBeVisible();
 await expect(ck.getByText('Hỗ trợ riêng')).toBeVisible();
 await expect(ck.getByRole('link',{name:'Liên hệ qua Zalo'})).toBeVisible();
 await expect(ck.getByText('Xác nhận')).toHaveCount(0);
});

test('clicking policy text in the preview opens the matching field',async({page})=>{
 await editor(page);
 await expandSections(page);await page.locator('.builder-section-item').filter({hasText:'Cam kết & chính sách'}).click();
 await builderPane(page,'Xem trước');
 const view=await preview(page);
 await view.getByRole('heading',{name:'Điều khoản, Chính sách đổi trả & Bảo mật'}).click();
 await expect(page.getByLabel('Tiêu đề trang',{exact:true})).toBeFocused();
 await builderPane(page,'Xem trước');
 await view.getByRole('heading',{name:'3. Chính sách bảo mật thông tin'}).click();
 await expect(page.getByLabel('Tiêu đề mục 3',{exact:true})).toBeFocused();
 await expect(page.locator('[data-policy-style="cardHeading"] > .builder-setting-group')).toHaveClass(/is-policy-target/);
 await builderPane(page,'Xem trước');
 await view.locator('.product-assurances').dispatchEvent('click');
 await expect(page.locator('.is-policy-target [data-policy-target="polAssurance"]')).toHaveCount(1);
});

test('typed \\n and real line breaks show as new lines everywhere on the storefront',async({page})=>{
 await mount(page,`import '/src/styles/global.css';import {installLineBreaks} from '/src/lib/line-breaks.js';installLineBreaks();function T(){const [t,set]=R.useState('Dòng một\\\\nDòng hai');return R.createElement('div',null,R.createElement('h2',{id:'a'},t),R.createElement('p',{id:'b'},'Thật\\nxuống'),R.createElement('button',{onClick:()=>set('Mới\\\\nhai')},'đổi'),R.createElement('textarea',{id:'c',defaultValue:'giữ\\\\nnguyên'}))};${render('R.createElement(T)')}`);
 await expect(page.locator('#a')).toHaveText('Dòng một\nDòng hai');
 expect((await page.locator('#a').boundingBox()).height).toBeGreaterThan(40);
 expect((await page.locator('#b').evaluate(el=>el.getClientRects().length&&el.offsetHeight))).toBeGreaterThan(30);
 await page.getByRole('button',{name:'đổi'}).click();
 await expect(page.locator('#a')).toHaveText('Mới\nhai');
 await expect(page.locator('#c')).toHaveValue('giữ\\nnguyên');
});
