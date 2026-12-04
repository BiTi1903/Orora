import {expect} from '@playwright/test';
export async function mount(page,code,modules={}){
 for(const [path,body] of Object.entries(modules))await page.route(`**/src/${path}*`,route=>route.fulfill({contentType:'application/javascript',body}));
 await page.route('**/qa-ui',route=>route.fulfill({contentType:'text/html',body:`<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module">import R from '/@react-refresh';R.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>t=>t;window.__vite_plugin_react_preamble_installed__=true;</script><script type="module">import {R,D,MemoryRouter} from '/qa/runtime.js';import '/src/App.css';import '/src/styles/admin.css';${code}</script>`}));
 await page.goto('/qa-ui');
}
export const render=element=>`D.createRoot(document.getElementById('root')).render(R.createElement(MemoryRouter,null,${element}));`;
export const fit=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
export async function reveal(control){
 for(const details of await control.locator('xpath=ancestor::details').all()){
  if(!await details.evaluate(el=>el.open))await details.locator(':scope > summary').click();
 }
}

export async function builderPane(page, name){
 const button=page.locator('.builder-compact-switch').getByRole('button',{name,exact:true});
 if(await button.isVisible())await button.click();
}

// Admin menu is collapsed on phones (≤ 800px); open it before choosing a section.
// Các trang nằm trong khu Cài đặt: mở mục Cài đặt rồi bấm tab tương ứng.
const SETTINGS_PAGES=new Set(['Thanh toán','Phí vận chuyển','Phiếu giao hàng','Chat AI','Bản dịch']);
export async function adminNav(page,name){
 const toggle=page.getByRole('button',{name:'Mở menu',exact:true});
 if(await toggle.isVisible())await toggle.click();
 await page.getByRole('navigation',{name:'Menu quản trị'}).getByRole('button',{name:SETTINGS_PAGES.has(name)?'Cài đặt':name,exact:true}).click();
 if(SETTINGS_PAGES.has(name))await page.getByRole('navigation',{name:'Các mục cài đặt'}).getByRole('button',{name,exact:true}).click();
}

// Danh sách mục của trình chỉnh giao diện chia nhóm thu/mở: mở hết các nhóm đang thu.
export async function expandSections(page){
 await page.locator('.builder-section-group-title').first().waitFor();
 const closed=page.locator('.builder-section-group-title[aria-expanded="false"]');
 for(let guard=0;guard<10&&await closed.count();guard++)await closed.first().click();
}
