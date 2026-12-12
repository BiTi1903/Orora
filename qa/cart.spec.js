import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';
test('cart requires a volume, merges matching lines, persists quantities and checks out multiple items together',async({page})=>{
 await mount(page,`import Cart from '/src/components/ShopCart.jsx';import Nav from '/src/components/MobileShopNav.jsx';import {useLocation} from '/qa/runtime.js';function Route(){const l=useLocation();return R.createElement('output',{'data-testid':'cart-route',style:{display:'block',overflowWrap:'anywhere'}},JSON.stringify({path:l.pathname,state:l.state}))};function Add(){return R.createElement(R.Fragment,null,R.createElement('button',{onClick:()=>window.dispatchEvent(new CustomEvent('orora-cart-add',{detail:{id:'1',source:{x:20,y:20}}}))},'Thêm thử'),R.createElement('button',{onClick:()=>window.dispatchEvent(new CustomEvent('orora-cart-add',{detail:{id:'2',source:{x:20,y:20}}}))},'Thêm món 2'))};${render("R.createElement(R.Fragment,null,R.createElement('main',{style:{height:2400}},R.createElement(Add)),R.createElement(Cart),R.createElement(Nav),R.createElement(Route))")}`,{'hooks/useHomeContent.js':'export default function home(){return {loading:false,navStyles:{mobile:{showBottomBar:true,safariLayout:"bar",afterTicker:false}}}}','hooks/useProducts.js':`export default function products(){return {products:[{id:'1',name:'Gel thử',price:'100000',volumeOptions:[{id:'a',label:'100 ml',price:'100000'},{id:'b',label:'200 ml',price:'180000'}]},{id:'2',name:'Serum thử',price:'220000'}],loading:false}}`});
 await page.getByRole('button',{name:'Thêm thử',exact:true}).click();const choose=page.getByRole('dialog',{name:'Chọn dung tích',exact:true});await expect(choose.getByRole('button',{name:'Thêm vào giỏ',exact:true})).toBeDisabled();await choose.getByRole('radio',{name:/^200 ml(?: ·|$)/}).check();await choose.getByRole('button',{name:'Thêm vào giỏ',exact:true}).click();await expect(choose).toHaveCount(0);
 await page.locator('[data-cart-target]:visible').last().click();const cart=page.getByRole('dialog',{name:'Giỏ hàng',exact:true});await expect(cart).toContainText('200 ml');await expect.poll(async()=>{const box=await cart.boundingBox();return Math.abs(box.y+box.height-page.viewportSize().height)}).toBeLessThan(3);await expect.poll(()=>page.evaluate(()=>document.body.style.overflow)).toBe('hidden');const initialScroll=await page.evaluate(()=>window.scrollY);await page.mouse.move(10,180);await page.mouse.wheel(0,350);await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(initialScroll);await expect(cart).toBeVisible();await cart.getByRole('button',{name:'Tăng số lượng Gel thử',exact:true}).click();await expect(cart.getByRole('spinbutton')).toHaveValue('2');await cart.getByRole('button',{name:'Giảm số lượng Gel thử',exact:true}).click();await expect(cart.getByRole('spinbutton')).toHaveValue('1');if(page.viewportSize().width===390)await page.screenshot({path:'/tmp/cart-compact.png'});await expect(cart).toContainText('180.000');await cart.getByRole('spinbutton').fill('3');await expect(cart).toContainText('540.000');await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('orora-cart-v1'))[0].quantity)).toBe(3);await cart.getByRole('button',{name:'Đóng cửa sổ',exact:true}).click();expect(await cart.evaluate(el=>el.getAnimations().some(animation=>animation.playbackRate===-1))).toBe(true);await expect(cart).toHaveCount(0);await page.getByRole('button',{name:'Thêm thử',exact:true}).click();await choose.getByRole('radio',{name:/^200 ml(?: ·|$)/}).check();await choose.getByRole('button',{name:'Thêm vào giỏ',exact:true}).click();await page.evaluate(()=>window.dispatchEvent(new Event('orora-cart-open')));await expect(cart.locator('.cart-row')).toHaveCount(1);await expect(cart.getByRole('spinbutton')).toHaveValue('4');
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent('orora-cart-remove',{detail:{id:'1',variantId:'b',quantity:1}})));
 await expect(cart.locator('.cart-row')).toHaveCount(1);await expect(cart.getByRole('spinbutton')).toHaveValue('3');
 await expect(cart.getByRole('link',{name:'Gel thử',exact:true})).toHaveCSS('box-shadow','none');await cart.getByRole('link',{name:'Gel thử',exact:true}).click();await expect(cart).toHaveCount(0);await expect(page.getByTestId('cart-route')).toContainText('"quantity":3');await expect(page.getByTestId('cart-route')).toContainText('"variantId":"b"');await expect(page.getByTestId('cart-route')).not.toContainText('"openOrder"');
 await page.getByRole('button',{name:'Thêm món 2',exact:true}).click();await page.evaluate(()=>window.dispatchEvent(new Event('orora-cart-open')));await expect(cart.locator('.cart-row')).toHaveCount(2);await expect(cart.getByRole('button',{name:'Mua ngay',exact:true})).toHaveCount(1);await cart.getByRole('button',{name:'Mua ngay',exact:true}).click();await expect(cart).toHaveCount(0);const checkout=page.getByRole('dialog',{name:'Đặt hàng trên website',exact:true});await expect(checkout).toBeVisible();await expect(checkout).toContainText('Giỏ hàng (2 sản phẩm)');await expect(checkout).toContainText('Gel thử (200 ml)');await expect(checkout).toContainText('Serum thử');await expect(checkout).toContainText('760.000');await checkout.getByRole('button',{name:'Đóng cửa sổ',exact:true}).click();await expect(checkout).toHaveCount(0);await page.evaluate(()=>window.dispatchEvent(new Event('orora-cart-open')));await cart.getByRole('button',{name:/^Xóa /}).first().click();await cart.getByRole('button',{name:/^Xóa /}).first().click();await expect(cart).toContainText('Giỏ hàng đang trống');await fit(page);
});

test('cart locks edits while the form loads and cancels a stale checkout from another tab', async ({page}) => {
 await mount(page, `import Cart from '/src/components/ShopCart.jsx';
  localStorage.setItem('orora-cart-v1',JSON.stringify([{id:'1',variantId:'',quantity:1}]));
  ${render("R.createElement(Cart)")}`, {
  'hooks/useHomeContent.js':'export default function home(){return {loading:false}}',
  'hooks/useProducts.js':"export default function products(){return {products:[{id:'1',name:'Mist',price:'349000'}],loading:false}}",
  'lib/load-order-form.js':`import {R} from '/qa/runtime.js';
   export const loadOrderForm=()=>new Promise(resolve=>{
    window.finishLoad=()=>resolve({default:({cartItems})=>R.createElement('output',{id:'chosen'},cartItems[0].quantity)});
   });`,
 });
 await page.evaluate(()=>window.dispatchEvent(new Event('orora-cart-open')));
 const buy=page.locator('.cart-checkout-btn');
 await buy.click();
 await expect(buy).toHaveAttribute('aria-busy','true');
 await expect(page.locator('.cart-quantity input')).toBeDisabled();
 await expect(page.locator('.cart-quantity button').last()).toBeDisabled();
 await expect(page.locator('.cart-row-remove')).toBeDisabled();
 await page.evaluate(()=>{
  localStorage.setItem('orora-cart-v1',JSON.stringify([{id:'1',variantId:'',quantity:2}]));
  window.dispatchEvent(new StorageEvent('storage',{key:'orora-cart-v1'}));
 });
 await expect(page.locator('.cart-quantity input')).toHaveValue('2');
 await page.evaluate(()=>window.finishLoad());
 await expect(buy).toBeEnabled();
 await expect(page.locator('#chosen')).toHaveCount(0);
 await buy.click();
 await page.evaluate(()=>window.finishLoad());
 await expect(page.locator('#chosen')).toHaveText('2');
});
