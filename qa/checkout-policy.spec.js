import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {mount,render} from './fixtures';

test('checkout policy opens in its own tab, directly and after reload',async({page})=>{
  const config=JSON.parse(readFileSync('vercel.json','utf8'));
  expect(config.rewrites).toContainEqual({source:'/:page(chinh-sach|tra-cuu-don-hang|danh-gia)',destination:'/api/storefront/page?sharePage=:page'});
  await mount(page,`import Order from '/src/components/OrderForm.jsx';${render("R.createElement(Order,{product:{id:'1',name:'SP',price:'100000'},home:{},onClose:()=>{}})")}`);
  const popup=page.waitForEvent('popup');
  await page.getByRole('link',{name:/Chính sách bảo mật/}).click();
  const policy=await popup;
  const heading=policy.getByRole('heading',{name:/Điều khoản, Chính sách/});
  await expect(heading).toBeVisible();
  await policy.goto('/chinh-sach');
  await expect(heading).toBeVisible();
  await policy.reload();
  await expect(heading).toBeVisible();
});

test('shopper applies a code and sees the discount before shipping is known',async({page})=>{
  await page.route('**/api/orders',route=>route.fulfill({json:{code:'THANKS',discount:10000}}));
  await mount(page,`import Order from '/src/components/OrderForm.jsx';${render("R.createElement(Order,{product:{id:'1',name:'SP',price:'100000'},home:{},onClose:()=>{}})")}`);
  await page.getByLabel('Mã quà',{exact:true}).fill('thanks');
  await page.getByRole('button',{name:'Áp dụng'}).click();
  await expect(page.locator('.checkout-gift-saving')).toContainText('−10.000');
  await expect(page.locator('.checkout-total')).toContainText('90.000');
  await page.getByLabel('Mã quà',{exact:true}).fill('');
  await expect(page.locator('.checkout-total')).toContainText('100.000');
});

test('changing the email after applying a code asks to apply it again',async({page})=>{
  const quoted=[];
  await page.route('**/api/orders',async route=>{const body=JSON.parse(route.request().postData());if(body.action!=='quotePromotion')return route.fulfill({json:{ok:true}});quoted.push(body.email||'');return route.fulfill({json:{code:'THANKS',discount:10000}});});
  await mount(page,`import Order from '/src/components/OrderForm.jsx';${render("R.createElement(Order,{product:{id:'1',name:'SP',price:'100000'},home:{},onClose:()=>{}})")}`);
  await page.locator('input[name=email]').fill('a@example.com');
  await page.getByLabel('Mã quà',{exact:true}).fill('thanks');
  await page.getByRole('button',{name:'Áp dụng'}).click();
  await expect(page.locator('.checkout-total')).toContainText('90.000');
  await page.locator('input[name=email]').fill('b@example.com');
  await expect(page.getByText('Email đã thay đổi. Hãy bấm Áp dụng lại mã ưu đãi.')).toBeVisible();
  await expect(page.locator('.checkout-total')).toContainText('100.000');
  await page.getByRole('button',{name:'Áp dụng'}).click();
  await expect(page.locator('.checkout-total')).toContainText('90.000');
  expect(quoted).toEqual(['a@example.com','b@example.com']);
});

test('admin creates a fixed-value promotion and can disable it',async({page})=>{
  await mount(page,`import Admin from '/src/admin/PromotionsAdmin.jsx';${render('R.createElement(Admin)')}`,{
    'admin/order-api.js':"const rows=new Map();export async function orderRequest(body){if(body)rows.set(body.code,body); return {promotions:[...rows.values()]};}"
  });
  await page.getByLabel('Mã khách nhập').fill('THANKS');
  await page.getByLabel('Kiểu giảm').selectOption('fixed');
  await page.getByLabel('Mức giảm (đồng)').fill('25000');
  await page.getByRole('button',{name:'Lưu mã'}).click();
  await page.getByRole('button',{name:'THANKS',exact:true}).click();
  await page.getByLabel('Cho phép sử dụng').uncheck();
  await page.getByRole('button',{name:'Lưu mã'}).click();
  await expect(page.locator('.gift-admin-row').filter({hasText:'Đã tắt'})).toBeVisible();
});

test('newsletter is opt-in: unchecked by default and only sent when the customer ticks it',async({page})=>{
  await mount(page,`import Order from '/src/components/OrderForm.jsx';${render("R.createElement(Order,{product:{id:'1',name:'SP',price:'100000'},home:{},onClose:()=>{}})")}`);
  const newsletter=page.getByRole('checkbox',{name:/Nhận tin về sản phẩm mới/});
  await expect(newsletter).not.toBeChecked();
  expect(await newsletter.evaluate(input=>new FormData(input.form).has(input.name))).toBe(false);
  await newsletter.check();
  expect(await newsletter.evaluate(input=>new FormData(input.form).has(input.name))).toBe(true);
  await expect(page.locator('input[name="consent"]')).not.toBeChecked();
});

test('reopened checkout retains the newsletter choice and exposes selection on request',async({page})=>{
  await mount(page,`import Order from '/src/components/OrderForm.jsx';${render("R.createElement(Order,{product:{id:'1',name:'SP',price:'100000'},home:{},onClose:()=>{}})")}`);
  const newsletter=page.getByRole('checkbox',{name:/Nhận tin về sản phẩm mới/});
  await newsletter.check();
  await page.reload();
  await expect(newsletter).toBeChecked();
  const edit=page.getByRole('button',{name:'Thay đổi',exact:true});
  await expect(edit).toHaveAttribute('aria-expanded','false');
  await edit.click();
  await expect(page.getByRole('button',{name:'Thu gọn',exact:true})).toHaveAttribute('aria-expanded','true');
});

test('newsletter consent uses localized inline feedback and submits once corrected', async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('orora_locale','en'));
 let sent=0;
 await page.route('**/api/subscribe',route=>{sent++;return route.fulfill({json:{message:'Subscribed'}});});
 await mount(page,`import {Newsletter} from '/src/components/Extras.jsx';${render('R.createElement(Newsletter)')}`,{'hooks/useHomeContent.js':'export default ()=>({newsletterButton:"Subscribe"})'});
 const form=page.locator('.news-form'), email=form.locator('[name=email]'), consent=form.locator('[name=consent]');
 await email.fill('customer@example.com');
 await form.getByRole('button').click();
 await expect(consent).toBeFocused();
 await expect(consent).toHaveAccessibleDescription('Tick the box to receive offers by email.');
 expect(sent).toBe(0);
 await consent.check();
 await expect(form.getByRole('alert')).toHaveCount(0);
 await form.getByRole('button').click();
 await expect(page.getByRole('status')).toHaveText('Subscribed');
 expect(sent).toBe(1);
});

test('checkout focuses invalid recipient fields and clears corrected inline feedback',async({page})=>{
 await mount(page,`import Order from '/src/components/OrderForm.jsx';${render("R.createElement(Order,{product:{id:'1',name:'SP',price:'100000'},home:{},onClose:()=>{}})")}`);
 const form=page.locator('.checkout-form'), name=form.locator('[name=name]'), phone=form.locator('[name=phone]');
 await form.locator('[type=submit]').click();
 await expect(name).toBeFocused();
 await expect.poll(()=>name.evaluate(el=>{
   const rect=el.getBoundingClientRect();
   return document.elementFromPoint(rect.x+20, rect.y+rect.height/2)===el;
 })).toBe(true);
 await expect(name).toHaveAccessibleDescription(/ít nhất 2 ký tự/);
 await name.fill('Hoa Mai');
 await form.locator('[type=submit]').click();
 await expect(phone).toBeFocused();
 await expect(phone).toHaveAccessibleDescription(/7 đến 15/);
 await phone.fill('0912345678');
 await expect(form.locator('.orora-field-note')).toHaveCount(0);
});

test('a delayed coupon for the previous email never discounts the new account',async({page})=>{
  let release, requested;
  await page.route('**/api/orders',async route=>{
    const data=route.request().postDataJSON();
    if(data.action!=='quotePromotion')return route.fulfill({json:{ok:true}});
    requested=data.email;
    if(requested==='first@example.invalid') await new Promise(done=>{release=done;});
    await route.fulfill({json:{discount:10000,code:'THANKS'}});
  });
  await mount(page,`import Order from '/src/components/OrderForm.jsx';${render("R.createElement(Order,{product:{id:'1',name:'Demo',price:'100000'},home:{},onClose:()=>{}})")}`);
  const email=page.locator('input[name=email]');
  const apply=page.getByRole('button',{name:'Áp dụng'});
  await email.fill('first@example.invalid');
  await page.locator('#gift-code').fill('THANKS');
  await apply.click();
  await expect.poll(()=>requested).toBe('first@example.invalid');
  await email.fill('second@example.invalid');
  release();
  await expect(apply).toBeEnabled();
  await expect(page.locator('.checkout-total')).toContainText('100.000');
  await expect(page.locator('.checkout-gift-saving')).toHaveCount(0);
  await apply.click();
  await expect.poll(()=>requested).toBe('second@example.invalid');
  await expect(page.locator('.checkout-total')).toContainText('90.000');
});
