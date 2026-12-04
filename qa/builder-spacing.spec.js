import {test,expect} from '@playwright/test';
import {mount,render,reveal,fit,builderPane,expandSections} from './fixtures';
async function builder(page, home = {}, products = []){await mount(page,`import Builder from '/src/admin/builder/VisualBuilder.jsx';${render("R.createElement('main',{className:'admin-main'},R.createElement(Builder))")}`,{
 'hooks/useHomeContent.js':'export default function home(){return {loading:false}}',
 'hooks/useProducts.js':`const list=${JSON.stringify(products)};export default function products(){return {products:list,loading:false}}`,
 'hooks/useCategories.js':'export default function categories(){return {categories:[]}}',
 'lib/api.js':`const list=${JSON.stringify(products)};export const getProducts=async()=>list;export const getProduct=async()=>null;export const getHomeContent=async()=>({...${JSON.stringify(home)},heroStyles:{title:{paddingRight:17,marginLeft:7,futureField:true}}});export const saveHomeContent=async value=>window.__saved=value;`,
});await page.locator('.builder-sections').getByRole('button',{name:/Hero/}).click();await page.getByLabel('Chọn thành phần cần sửa',{exact:true}).selectOption('title');}
test('all eight spacing controls retain drafts, render in preview and save only changed leaves',async({page},testInfo)=>{
 await builder(page);const side=page.getByLabel('Padding phải',{exact:true});await reveal(side);await expect(side).toHaveValue('17');await expect(page.getByLabel('Margin trái',{exact:true})).toHaveValue('7');
 const values={'Margin trên':4,'Margin phải':-8,'Margin dưới':8,'Margin trái':16,'Padding trên':12,'Padding phải':24,'Padding dưới':16,'Padding trái':12};
 for(const [name,value] of Object.entries(values))await page.getByLabel(name,{exact:true}).fill(String(value));
 const title=page.frameLocator('iframe').locator('[data-builder-key=title]');await expect(title).toHaveCSS('padding-right','24px');await expect(title).toHaveCSS('padding-left','12px');await expect(title).toHaveCSS('margin-right','-8px');await expect(title).toHaveCSS('margin-left','16px');
 await page.locator('.builder-sections').getByRole('button',{name:/Navbar/}).click();await page.locator('.builder-sections').getByRole('button',{name:/Hero/}).click();await expect(side).toHaveValue('24');
 await page.getByRole('button',{name:'💾 Lưu tất cả',exact:true}).click();await expect.poll(()=>page.evaluate(()=>window.__saved)).toEqual({heroStyles:{title:{marginTop:4,marginRight:-8,marginBottom:8,marginLeft:16,paddingTop:12,paddingRight:24,paddingBottom:16,paddingLeft:12}}});await fit(page);
 if(page.viewportSize().width===1440)await page.screenshot({path:testInfo.outputPath('builder-spacing.png'),fullPage:true});
});
test('section visibility has a readable state and saves just the selected section',async({page})=>{
 await builder(page);const toggle=page.getByRole('switch',{name:'Hiển thị Hero trên website',exact:true});await expect(toggle).toHaveText('Đang hiện');await toggle.click();await expect(toggle).toHaveAttribute('aria-checked','false');await expect(toggle).toHaveText('Đang ẩn');await page.getByRole('button',{name:'💾 Lưu tất cả',exact:true}).click();await expect.poll(()=>page.evaluate(()=>window.__saved)).toEqual({sectionVisibility:{hero:false}});await fit(page);
});

test('product detail separates the gallery from the purchase card and saves its lookbook design in the detail page', async ({page}) => {
 await page.route('https://video.example/clip.mp4', route => route.fulfill({ status: 204 }));
 await builder(page, {}, [{id:'sp-1', name:'Sản phẩm 1', price:'250.000đ', image:'/preview/product.svg', lookbook:{enabled:true, items:[{id:'clip', videoUrl:'https://video.example/clip.mp4'}]}}]);
 await expandSections(page);await page.locator('.builder-sections').getByRole('button',{name:/chi tiết SP/i}).click();
 await builderPane(page, 'Xem trước');
 await page.getByLabel('Chọn sản phẩm xem trước',{exact:true}).selectOption('sp-1');
 await builderPane(page, 'Chỉnh sửa');
 await page.getByLabel('Chọn thành phần cần sửa',{exact:true}).selectOption('pdLookbook');
 await page.getByLabel('Tiêu đề chính',{exact:true}).fill('Lookbook sản phẩm');
 await page.getByLabel('Tiêu đề video',{exact:true}).fill('Chất sản phẩm');
 await builderPane(page, 'Xem trước');
 const preview = page.frameLocator('iframe');
 await expect(preview.locator('.lookbook-card-title')).toHaveText('Chất sản phẩm');
 const video = preview.locator('.lookbook-video');
 await expect(video).toHaveJSProperty('muted',true);
 await expect(video).toHaveJSProperty('controls',false);
 await expect(video).toHaveJSProperty('loop',true);
 await expect(video).toHaveCSS('pointer-events','none');
 await expect(preview.locator('.lookbook-media button')).toHaveCount(0);
 await expect(preview.locator('.lookbook-title')).toContainText('Lookbook sản phẩm');
 await expect(preview.locator('.product-detail-content')).toHaveCSS('border-top-width','0px');
 const gallery = preview.locator('.product-detail-gallery');
 await expect(gallery).toHaveCSS('border-top-width','1px');
 await expect(gallery).not.toHaveCSS('background-color','rgba(0, 0, 0, 0)');
 await expect(preview.locator('.product-detail-gallery + .product-detail-info')).toHaveCSS('border-top-width','1px');
 await page.getByRole('button',{name:'💾 Lưu tất cả',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.__saved)).toEqual({productDetailStyles:{lookbook:{title:'Lookbook sản phẩm',itemOverrides:{'sp-1':{clip:{title:'Chất sản phẩm'}}}}}});
});

test('typography and spacing are typed directly: sizes, align, equal sides and reset',async({page})=>{
 await builder(page);
 const desktop=page.getByLabel('Cỡ chữ máy tính',{exact:true});await reveal(desktop);await desktop.fill('40');
 await page.getByLabel('Cỡ chữ điện thoại',{exact:true}).fill('28');
 await page.getByRole('button',{name:'Căn giữa',exact:true}).click();await expect(page.getByRole('button',{name:'Căn giữa',exact:true})).toHaveAttribute('aria-pressed','true');
 const top=page.getByLabel('Padding trên',{exact:true});await reveal(top);await top.fill('10');
 await page.getByRole('button',{name:'Đệm trong: đều 4 cạnh',exact:true}).click();
 for(const side of ['phải','dưới','trái'])await expect(page.getByLabel(`Padding ${side}`,{exact:true})).toHaveValue('10');
 const title=page.frameLocator('iframe').locator('[data-builder-key=title]');await expect(title).toHaveCSS('padding-bottom','10px');await expect(title).toHaveCSS('text-align','center');
 await page.getByRole('button',{name:'Khoảng cách ngoài: đặt lại',exact:true}).click();await expect(page.getByLabel('Margin trái',{exact:true})).toHaveValue('');
 await page.getByRole('button',{name:'💾 Lưu tất cả',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.__saved?.heroStyles?.title)).toMatchObject({fontSize:40,mobileFontSize:28,textAlign:'center',paddingTop:10,paddingRight:10,paddingBottom:10,paddingLeft:10,marginLeft:''});
});

test('type presets, copy and paste between parts, and saved presets live in the config',async({page})=>{
 await builder(page);
 const preset=page.getByLabel('Kiểu có sẵn',{exact:true}).first();await reveal(preset);
 await preset.selectOption({label:'Tiêu đề vừa · 40/28px'});
 await expect(page.getByLabel('Cỡ chữ máy tính',{exact:true})).toHaveValue('40');await expect(page.getByLabel('Cỡ chữ điện thoại',{exact:true})).toHaveValue('28');
 const title=page.frameLocator('iframe').locator('[data-builder-key=title]');await expect(title).toHaveCSS('font-weight','500');
 await page.getByRole('button',{name:'Sao chép kiểu',exact:true}).first().click();
 await page.getByRole('button',{name:'Lưu thành bộ kiểu',exact:true}).first().click();
 await page.getByLabel('Tên bộ kiểu',{exact:true}).fill('Tiêu đề ORORA');await page.getByRole('button',{name:'Lưu',exact:true}).click();
 await expect(page.getByText('Bộ kiểu của tôi (1)')).toBeVisible();
 await page.getByLabel('Chọn thành phần cần sửa',{exact:true}).selectOption('description');
 const paste=page.getByRole('button',{name:'Dán kiểu',exact:true}).first();await reveal(paste);await paste.click();
 await expect(page.getByLabel('Cỡ chữ máy tính',{exact:true}).first()).toHaveValue('40');
 await expect(page.getByLabel('Kiểu có sẵn',{exact:true}).first().locator('optgroup[label="Bộ kiểu của tôi"] option')).toHaveText(['Tiêu đề ORORA']);
 await page.getByRole('button',{name:'💾 Lưu tất cả',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.__saved)).toMatchObject({heroStyles:{title:{fontSize:40,mobileFontSize:28,fontWeight:500},description:{fontSize:40,mobileFontSize:28}},navStyles:{surfaces:{typePresets:[{name:'Tiêu đề ORORA',style:{fontSize:40,mobileFontSize:28,fontWeight:500}}]}}});
});
