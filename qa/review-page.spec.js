import {test,expect} from '@playwright/test';
import {mount,fit} from './fixtures';

test('customer rates each product, gets validation and a thank-you after sending',async({page},testInfo)=>{
 const posted=[];
 await page.route('**/api/storefront/reviews*',async route=>{
  if(route.request().method()==='POST'){posted.push(JSON.parse(route.request().postData()));return route.fulfill({json:{ok:true,count:2}});}
  return route.fulfill({json:{orderCode:'OW_1234C',displayName:'Anh N.',items:[{productId:'serum',name:'White Gel - Bodyplex',image:'/gallery1.jpg',variantLabel:'100 ml'},{productId:'gel',name:'Whip Care - Bodyplex',image:'/gallery2.jpg',variantLabel:''}]}});
 });
 await mount(page,`import Page from '/src/components/ReviewPage.jsx';import {MemoryRouter as Router} from '/qa/runtime.js';D.createRoot(document.getElementById('root')).render(R.createElement(Router,{initialEntries:['/danh-gia?o=abc&t=tok']},R.createElement(Page)));`,{'hooks/useHomeContent.js':'export default function home(){return {loading:false}}'});
 await expect(page.getByRole('heading',{name:/Đánh giá sản phẩm · OW_1234C/})).toBeVisible();
 await expect(page.getByLabel('Tên hiển thị')).toHaveValue('Anh N.');
 await page.getByRole('button',{name:'Gửi đánh giá'}).click();
 await expect(page.getByRole('alert')).toContainText('ít nhất một sản phẩm');
 const first=page.locator('.review-page-item').first();
 await first.getByText('5 sao · Rất hài lòng').click({force:true});
 await expect(first.getByText('Rất hài lòng',{exact:true})).toBeVisible();
 await first.locator('textarea').fill('Ngắn');
 await page.getByRole('button',{name:'Gửi đánh giá'}).click();
 await expect(page.getByRole('alert')).toContainText('ít nhất 10 ký tự');
 await first.locator('textarea').fill('Thấm nhanh, dịu nhẹ, rất hợp da mình.');
 await fit(page);
 if([390,1440].includes(page.viewportSize().width))await page.screenshot({path:testInfo.outputPath('review-page.png'),fullPage:true});
 await page.getByRole('button',{name:'Gửi đánh giá'}).click();
 await expect(page.getByRole('status')).toContainText('Cảm ơn bạn');
 expect(posted[0]).toMatchObject({o:'abc',t:'tok',displayName:'Anh N.',reviews:[{productId:'serum',rating:5,text:'Thấm nhanh, dịu nhẹ, rất hợp da mình.'}]});
});

test('admin texts apply to the review page and a late settings update keeps what the customer typed',async({page})=>{
 let gets=0;
 await page.route('**/api/storefront/reviews*',route=>{gets++;return route.fulfill({json:{orderCode:'OW_1234C',displayName:'Anh N.',items:[{productId:'serum',name:'White Gel',image:'',variantLabel:''}]}});});
 await mount(page,`import Page from '/src/components/ReviewPage.jsx';import {MemoryRouter as Router} from '/qa/runtime.js';D.createRoot(document.getElementById('root')).render(R.createElement(Router,{initialEntries:['/danh-gia?o=abc&t=tok']},R.createElement(Page)));`,{'hooks/useHomeContent.js':`import {R} from '/qa/runtime.js';export default function home(){const [value,set]=R.useState({loading:true});R.useEffect(()=>{window.__loadHome=()=>set({loading:false,reviewPageText:{invalid:'Link hết hạn rồi',star5:'Tuyệt vời',submit:'Gửi ngay'}});},[]);return value;}`});
 const first=page.locator('.review-page-item').first();
 await first.locator('textarea').fill('Thấm nhanh, dịu nhẹ, rất hợp da mình.');
 await first.getByText(/^5 sao · /).click({force:true});
 await page.evaluate(()=>window.__loadHome());
 await expect(page.getByRole('button',{name:'Gửi ngay'})).toBeVisible();
 await expect(first.getByText('Tuyệt vời',{exact:true})).toBeVisible();
 await expect(first.locator('textarea')).toHaveValue('Thấm nhanh, dịu nhẹ, rất hợp da mình.');
 expect(gets).toBe(1);
});

test('an expired review link shows a message in the current storefront language',async({page})=>{
 await page.route('**/api/storefront/reviews*',route=>route.fulfill({status:403,json:{message:'Liên kết đánh giá không hợp lệ hoặc đã hết hạn. Vui lòng mở lại từ email ORORA.'}}));
 await mount(page,`import Page from '/src/components/ReviewPage.jsx';import {setLocale} from '/src/lib/i18n.js';window.changeLanguage=setLocale;setLocale('en');D.createRoot(document.getElementById('root')).render(R.createElement(MemoryRouter,null,R.createElement(Page)));`,{'hooks/useHomeContent.js':'export default function home(){return {loading:false}}'});
 await expect(page.getByRole('alert')).toContainText('This review link is invalid');
 await page.evaluate(()=>window.changeLanguage('ja'));
 await expect(page.getByRole('alert')).toContainText('レビュー用リンク');
});
