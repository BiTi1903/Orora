import {test,expect} from '@playwright/test';
import {mount,render} from './fixtures';

test('the cart reminder link refills and opens the cart once, then cleans the address',async({page})=>{
 await mount(page,`history.replaceState(null,'','/qa-ui?cart=1~b~2,2~~1&utm_source=email');import Cart from '/src/components/ShopCart.jsx';${render("R.createElement(Cart)")}`,{
  'hooks/useHomeContent.js':'export default function home(){return {loading:false,shopLinks:{paymentMethods:["cod"]}}}',
  'hooks/useProducts.js':"export default function products(){return {products:[{id:'1',name:'Gel thử',price:'150000',volumeOptions:[{id:'a',label:'100 ml',price:'150000'},{id:'b',label:'200 ml',price:'180000'}]},{id:'2',name:'Serum thử',price:'220000'}],loading:false}}",
 });
 const cart=page.getByRole('dialog',{name:'Giỏ hàng',exact:true});
 await expect(cart).toBeVisible();
 await expect(cart.locator('.cart-row')).toHaveCount(2);
 await expect(cart).toContainText('200 ml');
 await expect.poll(()=>page.evaluate(()=>location.search)).toBe('?utm_source=email');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('orora-cart-v1')))).toEqual([{id:'1',variantId:'b',quantity:2},{id:'2',variantId:'',quantity:1}]);
});

test('checkout shows the reminder notice under the email field only when reminders are on',async({page})=>{
 await mount(page,`import Order from '/src/components/OrderForm.jsx';${render("R.createElement(Order,{product:{id:'1',name:'SP',price:'100000'},home:{},onClose:()=>{}})")}`,{'hooks/useHomeContent.js':'export default function home(){return {loading:false}}'});
 await expect(page.getByText('ORORA có thể gửi 1 email nhắc giỏ hàng')).toBeVisible();
 const saved=[];
 await page.route('**/api/orders',route=>{saved.push(JSON.parse(route.request().postData()));return route.fulfill({json:{ok:true}});});
 await page.locator('input[name=name]').fill('Nguyễn An');
 await page.locator('input[name=email]').fill('an@example.com');
 await page.locator('input[name=email]').blur();
 await expect.poll(()=>saved.length).toBe(1);
 expect(saved[0]).toMatchObject({action:'saveCheckoutDraft',email:'an@example.com',name:'Nguyễn An',items:[{productId:'1',variantId:'',quantity:1}]});
});

test('editing and clearing an email revokes the saved recipient immediately',async({page})=>{
 const writes=[];
 await page.route('**/api/orders',route=>{writes.push(route.request().postDataJSON());return route.fulfill({json:{ok:true}});});
 await mount(page,`import Order from '/src/components/OrderForm.jsx';${render("R.createElement(Order,{product:{id:'1',name:'SP',price:'100000'},home:{},onClose:()=>{}})")}`);
 const email=page.locator('input[name=email]');
 await email.fill('old@example.com');
 await email.blur();
 await email.fill('');
 await expect.poll(()=>writes.length).toBe(2);
 await email.fill('new@example.com');
 await email.blur();
 await expect.poll(()=>writes.length).toBe(3);
 writes.sort((a,b)=>a.revision-b.revision);
 expect(writes[1]).toMatchObject({draftId:writes[0].draftId,revision:2,clear:true});
 expect(writes[2]).toMatchObject({draftId:writes[0].draftId,revision:3,email:'new@example.com'});
});
