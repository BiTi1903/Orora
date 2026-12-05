import {test,expect} from '@playwright/test';
import {mount,render,fit} from './fixtures';

// Ô tăng giảm số lượng ở trang chi tiết: mặc định nằm giữa hàng, Admin đổi được sang sát nhãn hoặc sát mép phải.
test('product quantity stepper sits in the middle of its row by default and Admin can move it',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await mount(page,`import Detail from '/src/components/ProductDetail.jsx';import {ProductDetailSettings} from '/src/admin/builder/ProductDetailPanels.jsx';function Fixture(){const [productDetail,setDetail]=R.useState({});return R.createElement(R.Fragment,null,R.createElement('aside',null,R.createElement(ProductDetailSettings,{selected:'pdQuantity',data:{type:'pdQuantity'},productDetail,onChange:patch=>setDetail(value=>({...value,...patch})),onStyleChange:()=>{}})),R.createElement('main',null,R.createElement(Detail,{preview:true,previewStyles:productDetail,previewProduct:{id:'test',name:'White Gel - Bodyplex',price:'409000',description:'Gel dưỡng.'},previewProducts:[]})))};${render('R.createElement(Fixture)')}`,{
  'hooks/useHomeContent.js':'export default function home(){return {loading:false}}',
  'hooks/useProducts.js':'export default function products(){return {products:[],loading:false}}',
  'hooks/useCategories.js':'export default function categories(){return {categories:[]}}',
 });
 const row=page.locator('main .product-quantity-row');
 const offset=()=>row.evaluate(el=>{const r=el.getBoundingClientRect(),c=el.querySelector('.product-quantity-control').getBoundingClientRect(),l=el.querySelector('label').getBoundingClientRect();return {center:(c.left+c.width/2)-(r.left+r.width/2),gapToLabel:c.left-l.right,toRight:r.right-c.right};});
 await expect(row).toBeVisible();
 expect(Math.abs((await offset()).center)).toBeLessThan(1);
 const position=page.getByLabel('Vị trí ô trong hàng',{exact:true});
 await expect(position).toHaveValue('center');
 await position.selectOption('start');
 await expect.poll(async()=>(await offset()).gapToLabel).toBeLessThan(20);
 await position.selectOption('end');
 await expect.poll(async()=>(await offset()).toRight).toBeLessThan(1);
 await position.selectOption('center');
 await expect.poll(async()=>Math.abs((await offset()).center)).toBeLessThan(1);
 await fit(page);expect(errors).toEqual([]);
});
