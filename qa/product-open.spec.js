import {test,expect} from '@playwright/test';
import {mount} from './fixtures';

// Trang chi tiết mở ngay từ danh mục đã tải; tải bản mới lỗi không thay sản phẩm đang hiện bằng trang báo lỗi.
const mocks={
 'hooks/useHomeContent.js':`export default function home(){return {loading:false,productDetailStyles:{},productPolicies:[]}}`,
 'hooks/useProducts.js':'export default function products(){return {products:[],loading:false}}',
 'hooks/useCategories.js':'export default function categories(){return {categories:[]}}',
 'lib/public-catalog.js':`export const getProduct=()=>new Promise((_,reject)=>{window.failLoad=()=>reject(new Error('offline'));});`,
};
const product={id:'p1',slug:'gel',name:'Gel dưỡng ẩm',price:'250000',description:'Dịu nhẹ mỗi ngày'};
const app=catalog=>`import Detail from '/src/components/ProductDetail.jsx';import {setPublicCatalogSource} from '/src/lib/product-catalog-peek.js';import {Routes,Route} from '/qa/runtime.js';
 setPublicCatalogSource(()=>${JSON.stringify(catalog)});
 D.createRoot(document.getElementById('root')).render(R.createElement(MemoryRouter,{initialEntries:['/product/gel']},R.createElement(Routes,null,R.createElement(Route,{path:'/product/:id',element:R.createElement(Detail)}))));`;

test('a product already in the loaded catalog opens at once and stays when the fresh read fails',async({page})=>{
 await mount(page,app([product,{id:'p2',slug:'an',name:'Sản phẩm ẩn',active:false}]),mocks);
 const title=page.getByRole('heading',{level:1,name:'Gel dưỡng ẩm'});
 await expect(title).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>typeof window.failLoad)).toBe('function');
 await page.evaluate(()=>window.failLoad());await page.waitForTimeout(100);
 await expect(title).toBeVisible();
 await expect(page.getByText('Chưa tải được sản phẩm',{exact:true})).toHaveCount(0);
});

test('without a loaded catalog the page waits for the read and shows the retry screen when it fails',async({page})=>{
 await mount(page,app(null),mocks);
 await expect.poll(()=>page.evaluate(()=>typeof window.failLoad)).toBe('function');
 await expect(page.getByRole('heading',{level:1,name:'Gel dưỡng ẩm'})).toHaveCount(0);
 await page.evaluate(()=>window.failLoad());
 await expect(page.getByRole('heading',{name:'Chưa tải được sản phẩm'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Thử tải lại'})).toBeVisible();
});
