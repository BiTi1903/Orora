import {test, expect} from '@playwright/test';
import {mount, render, fit} from './fixtures';

test('translation drafts survive paging and filtering', async ({page}) => {
  await page.route('**/*firebase_firestore.js*', route => route.fulfill({
    contentType:'application/javascript',
    body:`export const collection=()=>null,doc=()=>null,runTransaction=()=>null;
      export const getDocFromServer=async()=>({data:()=>({phraseOverrides:{example:{vi:"Cần tư vấn",en:"Need advice",ja:"ご相談"}}})});
      let reads=0;
      export const getDocsFromServer=async()=>{const prefix=++reads===1?'Sản phẩm ':'Mới ';return {docs:Array.from({length:12},(_,i)=>({id:String(i),data:()=>({name:prefix+i})}))}};`
  }));
  await mount(page, `import ConfirmProvider from '/src/admin/ConfirmDialog.jsx';import Editor from '/src/admin/TranslationAdmin.jsx';${render("R.createElement(ConfirmProvider,null,R.createElement(Editor))")}`, {
    'lib/firebase.js':'export const db={};'
  });
  const items = page.locator('.translation-row');
  await expect(items).toHaveCount(8);
  await items.first().click();
  await page.getByRole('textbox',{name:'Tiếng Anh',exact:true}).fill('First product');
  await page.getByRole('button',{name:'Sau',exact:true}).click();
  await expect(items).toHaveCount(4);
  await page.getByLabel('Lọc bản dịch').selectOption('changed');
  await expect(items).toHaveCount(1);
  await expect(page.getByRole('textbox',{name:'Tiếng Anh',exact:true})).toHaveValue('First product');
  const reload = page.getByRole('button',{name:'Tải lại bản dịch',exact:true});
  await reload.click();
  await page.getByRole('dialog',{name:'Tải lại bản dịch'}).getByRole('button',{name:'Hủy'}).click();
  await expect(page.getByRole('textbox',{name:'Tiếng Anh',exact:true})).toHaveValue('First product');
  await reload.click();
  await page.getByRole('dialog',{name:'Tải lại bản dịch'}).getByRole('button',{name:'Tải lại và bỏ thay đổi'}).click();
  await expect(page.getByRole('status')).toHaveText('Đã tải bản dịch mới nhất từ máy chủ.');
  await expect(items.first()).toContainText('Mới 0');
  await expect(page.getByRole('textbox',{name:'Tiếng Anh',exact:true})).toHaveValue('');
  await page.getByRole('button',{name:'Dịch theo cụm từ',exact:true}).click();
  await page.getByRole('searchbox',{name:'Tìm cụm từ'}).fill('can tu van');
  await expect(page.getByText('Need advice',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Sửa',exact:true}).click();
  await expect(page.getByRole('textbox',{name:'Tiếng Anh',exact:true})).toHaveValue('Need advice');
  await fit(page);
});

test('published phrases match whole text and restore Vietnamese', async ({page}) => {
  await mount(page, `
    import {translateVisiblePhrases} from '/src/lib/phrase-overrides.js';
    const root = document.getElementById('root');
    root.innerHTML = '<p id="label">Cần tư vấn</p><p id="long">Cần tư vấn ngay</p>';
    window.restorePhrases = translateVisiblePhrases(root, {example:{vi:'Cần tư vấn',en:'Need advice'}}, 'en');
    setTimeout(() => root.insertAdjacentHTML('beforeend', '<p id="late">Cần tư vấn</p>'), 10);
  `);
  await expect(page.locator('#label')).toHaveText('Need advice');
  await expect(page.locator('#long')).toHaveText('Cần tư vấn ngay');
  await expect(page.locator('#late')).toHaveText('Need advice');
  await page.evaluate(() => window.restorePhrases());
  await expect(page.locator('#label')).toHaveText('Cần tư vấn');
  await expect(page.locator('#late')).toHaveText('Cần tư vấn');
});

test('clearing a saved translation and deleting a phrase both persist', async ({page}) => {
  await page.route('**/*firebase_firestore.js*', route => route.fulfill({
    contentType: 'application/javascript',
    body: `
      const docs = {
        home: {
          heroTitle: 'ORORA',
          translationSheet: { '["home","heroTitle"]': { vi: 'ORORA', en: 'Wrong EN', ja: '' } },
          phraseOverrides: { '"Cần tư vấn"': { vi: 'Cần tư vấn', en: 'Need advice', ja: 'ご相談' } },
        },
        productCategories: { items: [{ id: 'cat-1', name: 'Dưỡng môi' }] },
      };
      export const collection = () => ({ kind: 'products' });
      export const doc = (_db, col, id) => ({ col, id });
      export const getDocFromServer = async (ref) => ({ data: () => structuredClone(docs[ref.id] || {}) });
      export const getDocsFromServer = async () => ({ docs: [] });
      export const runTransaction = async (_db, fn) => fn({
        get: async (ref) => ({ data: () => structuredClone(docs[ref.id] || {}) }),
        update: (ref, patch) => { Object.assign(docs[ref.id], patch); },
        set: (ref, patch) => { Object.assign(docs[ref.id], patch); },
      });
      window.__savedDocs = docs;
    `,
  }));
  await mount(page, `import ConfirmProvider from '/src/admin/ConfirmDialog.jsx';import Editor from '/src/admin/TranslationAdmin.jsx';${render("R.createElement(ConfirmProvider,null,R.createElement(Editor))")}`, {
    'lib/firebase.js': 'export const db={};',
  });
  await expect(page.locator('.translation-row')).toHaveCount(2);
  await expect(page.locator('.translation-row').first()).toContainText('Danh mục sản phẩm › Danh mục #1 › Tên danh mục');
  await page.locator('.translation-row').filter({hasText:'ORORA'}).click();
  await expect(page.getByRole('textbox', { name: 'Tiếng Anh', exact: true })).toHaveValue('Wrong EN');
  await page.getByRole('button', { name: 'Xóa về mặc định' }).click();
  const saveBtn = page.getByRole('button', { name: 'Lưu 1 mục' });
  await expect(saveBtn).toBeEnabled();
  await saveBtn.click();
  await expect(page.getByRole('status')).toContainText('Đã lưu 1 bản dịch.');
  const sheet = await page.evaluate(() => window.__savedDocs.home.translationSheet);
  expect(sheet['["home","heroTitle"]']).toBeUndefined();

  await page.getByRole('button', { name: 'Dịch theo cụm từ', exact: true }).click();
  await expect(page.getByText('Need advice', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Xóa', exact: true }).click();
  await page.getByRole('dialog', { name: 'Xóa bản dịch' }).getByRole('button', { name: 'Xóa bản dịch' }).click();
  await expect(page.getByText('Need advice', { exact: true })).toHaveCount(0);
  await fit(page);
});

test('admin help opens on hover or tap', async ({page}) => {
  await mount(page, `import Help from '/src/admin/TranslationHelp.jsx';${render("R.createElement(Help,{label:'nhập Excel'},'Điền bản dịch rồi bấm Lưu.')")}`);
  const help = page.getByRole('button',{name:'Hướng dẫn nhập Excel'});
  const tooltip = page.getByRole('tooltip');
  if (page.viewportSize().width > 900) {
    await help.hover();
    await expect(tooltip).toBeVisible();
    await page.mouse.move(400,400);
  }
  await help.click();
  await expect(tooltip).toBeVisible();
  await help.press('Escape');
  await expect(help).toHaveAttribute('aria-expanded','false');
});

test('automatic translations can be paused and missing languages filled without replacing manual copy', async ({page})=>{
  await page.route('**/*firebase_firestore.js*',route=>route.fulfill({
    contentType:'application/javascript',
    body:`const data={translationQueue:{enabled:true},home:{heroTitle:"Mới",translationSheet:{'["home","heroTitle"]':{vi:"Mới",en:"New arrivals"}}}};
    window.translationFixture=data;
    export const collection=()=>null,doc=(_db,_collection,id)=>id;
    export const runTransaction=async(_db,action)=>action({set:(id,patch)=>Object.assign(data[id],patch)});
    export const getDocFromServer=async id=>({data:()=>data[id]}), getDocsFromServer=async()=>({docs:[]});`
  }));
  await mount(page,`import ConfirmProvider from '/src/admin/ConfirmDialog.jsx';import Editor from '/src/admin/TranslationAdmin.jsx';${render("R.createElement(ConfirmProvider,null,R.createElement(Editor))")}`,{
    'lib/firebase.js':'export const db={};',
    'admin/order-api.js':`export async function orderRequest(body,params) {
      const {translationQueue,home}=window.translationFixture;
      if(translationQueue.enabled && translationQueue.work?.["doc:home"] && params.translations===1) {
        Object.values(home.translationSheet)[0].ja="新着";
        return {saved:1};
      }
    }`
  });
  const toggle=page.getByLabel('Tự dịch khi lưu nội dung mới');
  const fill=page.getByRole('button',{name:/Dịch phần còn thiếu/});
  await expect(fill).toBeEnabled();
  await toggle.uncheck();
  await expect(fill).toBeDisabled();
  expect(await page.evaluate(()=>window.translationFixture.translationQueue.enabled)).toBe(false);
  await toggle.check();
  await fill.click();
  await expect(fill).toContainText('(0)');
  await page.locator('.translation-row').first().click();
  await expect(page.getByRole('textbox',{name:'Tiếng Anh',exact:true})).toHaveValue('New arrivals');
  await expect(page.getByRole('textbox',{name:'Tiếng Nhật',exact:true})).toHaveValue('新着');
  await fit(page);
});
