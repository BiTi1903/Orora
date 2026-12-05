import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';

// Hai nút Thêm vào giỏ / Mua ngay trên máy tính: mặc định rộng bằng nhau; Admin chọn được cho nút Mua ngay rộng hơn.
test('add-to-cart and buy-now buttons are equal width by default and Admin can widen buy-now',async({page})=>{
 test.skip(page.viewportSize().width<=380,'Màn rất hẹp xếp hai nút thành một cột.');
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await mount(page,`import Detail from '/src/components/ProductDetail.jsx';import Settings from '/src/admin/builder/PurchaseOptionsSettings.jsx';function Fixture(){const [purchaseOptions,setOptions]=R.useState({});return R.createElement(R.Fragment,null,R.createElement('aside',null,R.createElement(Settings,{value:purchaseOptions,onChange:patch=>setOptions(value=>({...value,...patch}))})),R.createElement('main',null,R.createElement(Detail,{preview:true,previewStyles:{purchaseOptions},previewProduct:{id:'test',name:'White Gel - Bodyplex',price:'409000',description:'Gel dưỡng.'},previewProducts:[]})))};${render('R.createElement(Fixture)')}`,{
  'hooks/useHomeContent.js':'export default function home(){return {loading:false}}',
  'hooks/useProducts.js':'export default function products(){return {products:[],loading:false}}',
  'hooks/useCategories.js':'export default function categories(){return {categories:[]}}',
 });
 const pair=page.locator('main .purchase-cta-pair');
 const widths=()=>pair.evaluate(el=>[...el.children].map(child=>child.getBoundingClientRect().width));
 await expect(pair).toBeAttached();
 const [cart,buy]=await widths();
 expect(Math.abs(cart-buy)).toBeLessThan(1);
 const select=page.getByRole('combobox',{name:'Độ rộng 2 nút mua',exact:true});
 await expect(select).toHaveValue('equal');
 await select.selectOption('buy-wide');
 await expect.poll(async()=>{const [a,b]=await widths();return b-a;}).toBeGreaterThan(10);
 await select.selectOption('equal');
 await expect.poll(async()=>{const [a,b]=await widths();return Math.abs(b-a);}).toBeLessThan(1);
 await fit(page);expect(errors).toEqual([]);
});
