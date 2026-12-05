import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';

// Các mục trang chủ cách nhau đều theo một số chung, có đường kẻ mảnh phân cách; Admin › Giao diện chung chỉnh được.
test('home sections share one spacing with a thin divider and Admin can change both',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await mount(page,`import '/src/styles/global.css';import {ThemeSettingsPanel} from '/src/admin/builder/NavbarPanels.jsx';import {applyGlassSurfaces} from '/src/lib/glass-surfaces.js';
 function Fixture(){const [navbar,setNavbar]=R.useState({});const surfaces=navbar.navStyles?.surfaces||{};R.useEffect(()=>applyGlassSurfaces(document.documentElement,surfaces),[JSON.stringify(surfaces)]);
  return R.createElement(R.Fragment,null,R.createElement('aside',null,R.createElement(ThemeSettingsPanel,{navbar,onChange:patch=>setNavbar(value=>({...value,...patch}))})),
   R.createElement('main',null,R.createElement('section',{className:'collection'},R.createElement('p',null,'Sản phẩm')),R.createElement('section',{className:'about'},R.createElement('p',null,'Câu chuyện')),R.createElement('section',{className:'newsletter'},R.createElement('p',null,'Đăng ký')),R.createElement('footer',{className:'footer'},R.createElement('p',null,'Chân trang'))));}
 ${render('R.createElement(Fixture)')}`,{'hooks/useProducts.js':'export default function products(){return {products:[],loading:false}}'});
 const mobile=page.viewportSize().width<=768;
 const about=page.locator('main > .about'),newsletter=page.locator('main > .newsletter'),footer=page.locator('main > .footer');
 const space=mobile?'36px':'56px';
 await expect(about).toHaveCSS('padding-top',space);await expect(about).toHaveCSS('padding-bottom',space);
 await expect(newsletter).toHaveCSS('margin-top',space);await expect(footer).toHaveCSS('padding-top',space);
 await expect(about).toHaveCSS('border-top-width','1px');await expect(footer).toHaveCSS('border-top-width','1px');
 await expect(page.locator('main > .collection')).toHaveCSS('border-top-width','0px');
 await page.getByText('Khoảng cách các mục trang chủ',{exact:true}).click();
 await page.getByLabel(mobile?'Khoảng đệm trên/dưới mỗi mục — điện thoại (px)':'Khoảng đệm trên/dưới mỗi mục — máy tính (px)',{exact:true}).fill('40');
 await expect(about).toHaveCSS('padding-top','40px');await expect(newsletter).toHaveCSS('margin-bottom','40px');
 await page.getByRole('switch',{name:'Đường kẻ mảnh phân cách giữa các mục',exact:true}).uncheck();
 await expect(about).toHaveCSS('border-top-width','0px');
 await fit(page);expect(errors).toEqual([]);
});

// Xem trước toàn trang trong Admin (mỗi mục bọc trong .builder-fullpage-slot) cũng theo cùng khoảng cách và đường kẻ.
test('full-page Admin preview uses the same home section spacing and dividers',async({page})=>{
 await mount(page,`import '/src/styles/global.css';import {applyGlassSurfaces} from '/src/lib/glass-surfaces.js';applyGlassSurfaces(document.documentElement,{homeSpace:48,homeSpaceMobile:30});
 const slot=(name,tag='section')=>R.createElement('div',{className:'builder-fullpage-slot',key:name},R.createElement(tag,{className:name},R.createElement('p',null,name)));
 ${render("R.createElement('div',{className:'builder-fullpage-home'},slot('collection'),slot('about'),slot('newsletter'),slot('footer','footer'))")}`);
 const space=page.viewportSize().width<=768?'30px':'48px';
 await expect(page.locator('.builder-fullpage-slot > .about')).toHaveCSS('padding-top',space);
 await expect(page.locator('.builder-fullpage-slot > .newsletter')).toHaveCSS('margin-top',space);
 await expect(page.locator('.builder-fullpage-slot > .footer')).toHaveCSS('padding-top',space);
 await expect(page.locator('.builder-fullpage-slot > .about')).toHaveCSS('border-top-width','1px');
 await expect(page.locator('.builder-fullpage-slot > .collection')).toHaveCSS('border-top-width','0px');
});
