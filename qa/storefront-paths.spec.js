import { test, expect } from '@playwright/test';

async function setup(page) {
  const home = {shopLinks:{checkoutEnabled:true},heroTitle:'ORORA',heroButtonLink:'#about',shopButtonLink:'#shop',shopButtonText:'Xem sản phẩm',
    collectionTitle:'Sản phẩm',homeSectionOrder:['collection'],navStyles:{surfaces:{layout:'pink'}},
    productDetailStyles:{},productPolicies:[],sectionVisibility:{about:false,productneeds:false}};
  const products = [{id:'1',name:'Gel',slug:'gel',categoryId:'id-1',price:'349000'}, {id:'2',name:'Mist',slug:'mist',categoryId:'id-2',price:'429000'}];
  await page.route('**/api/storefront-shell', r => r.fulfill({json:{content:home}}));
  await page.route('**/api/storefront/catalog',r=>r.fulfill({json:{products}}));
  await page.route('**/api/storefront/stock*',r=>r.fulfill({json:{availability:{}}}));
  await page.route('**/api/orders*',r=>r.fulfill({json:{}}));
  await page.route('**/src/lib/live-home-client.js*', r => r.fulfill({contentType:'application/javascript',body:
    'export function listenHome(next){next('+JSON.stringify(home)+');return()=>{}};export function listenCategories(next){next([{id:"id-1",name:"Trắng Da"},{id:"id-2",name:"Dưỡng Da"}]);return()=>{}}'}));
}

test('legacy URLs, reloads and category selection keep the language and campaign',async({page})=>{
  await setup(page);
  await page.goto('/en?utm_source=shop&category=id-1#shop');
  await expect(page).toHaveURL(/\/en\/san-pham\/trang-da\?utm_source=shop$/);
  await expect(page.locator('#shop')).toContainText('Gel');
  await expect(page.locator('#shop')).not.toContainText('Mist');
  await page.reload();
  await expect(page.locator('#shop')).toBeInViewport();
  await page.locator('#shop button[aria-pressed]').filter({hasText:/Dưỡng Da|Skincare/i}).first().click();
  await expect(page).toHaveURL(/\/en\/san-pham\/duong-da\?utm_source=shop$/);
  await expect(page.locator('#shop')).toContainText('Mist');
  await expect(page.locator('.hero-btn-primary')).toHaveAttribute('href','/en/san-pham');
  await page.goto('/jp/chinh-sach#bao-mat');
  await expect(page).toHaveURL(/\/jp\/chinh-sach\/bao-mat$/);
  await expect(page.locator('#bao-mat')).toBeInViewport();
});

test('Back, outside click and continue keep the same checkout and preserve navigation history',async({page})=>{
  await setup(page);
  await page.goto('/san-pham');
  await page.locator('#shop a[href="/product/gel"]:visible').first().click();
  await page.locator('.purchase-cta-buy:visible, .product-mobile-buy-cta:visible').first().click();
  const dialog=page.locator('.order-form-modal');
  const field=dialog.locator('input[name=name]');
  await field.fill('Khách thử');
  await expect.poll(()=>dialog.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1);
  await page.goBack();
  const alert = page.getByRole('alertdialog');
  await expect(alert).toBeVisible();
  await expect(page).toHaveURL(/\/product\/gel$/);
  await alert.getByText('Tiếp tục nhập').click();
  await expect(field).toHaveValue('Khách thử');
  await page.mouse.click(4,4);
  await expect(alert).toBeVisible();
  await expect(alert).toHaveCSS('border-top-width','2px');
  await page.screenshot({path:test.info().outputPath('leave.png')});
  await alert.getByRole('button',{name:'Đóng form'}).click();
  await expect(dialog).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/\/san-pham$/);
});

test('tracking validates locally and accepts the matching four digits with a code',async({page})=>{
  await setup(page);
  let calls=0;
  await page.route('**/api/order-tracking',r=>{calls++;return r.fulfill({json:{orders:[]}})});
  await page.goto('/jp/tra-cuu-don-hang?code=OW_TEST');
  const phone=page.locator('#lookup-code-phone');
  await expect(phone).toBeFocused();
  for(const value of ['', 'abcdefg','12345']){
    await phone.fill(value);
    await page.locator('.order-tracking-submit').click();
    await expect(page.locator('#lookup-problem')).toContainText('下4桁');
    await expect(phone).toBeFocused();
  }
  expect(calls).toBe(0);
  await phone.fill('1234');
  await phone.press('Enter');
  await expect.poll(()=>calls).toBe(1);
  await expect(page.locator('#lookup-problem')).toHaveCount(0);
});
