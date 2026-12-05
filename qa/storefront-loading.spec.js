import {test,expect} from '@playwright/test';
import {mount,render} from './fixtures';

test('touch screens do not download the hover-only alternate product image',async({page})=>{
 await page.addInitScript(()=>{const original=window.matchMedia.bind(window);window.matchMedia=query=>query.includes('pointer: fine')?{matches:false,media:query,addEventListener(){},removeEventListener(){}}:original(query);});
 const requested=[];page.on('request',request=>{if(request.url().includes('alternate'))requested.push(request.url());});
 await mount(page,`import Card from '/src/components/ProductCard.jsx';${render('R.createElement(Card,{image:"/gallery1.jpg",secondaryImage:"/gallery2.jpg?alternate",name:"ORORA",slug:"gel"})')}`);
 await expect(page.locator('.gallery-image img').first()).toBeVisible();
 await expect(page.locator('.gallery-image-secondary')).toHaveCount(0);
 expect(requested).toEqual([]);
});

test('home page waits for the prebuilt shell and first paint before opening the Firebase gate',async({page})=>{
 await mount(page,`history.replaceState(null,'','/');let release;window.__ororaShellPromise=new Promise(resolve=>{release=resolve;});window.__release=()=>release({hero:{}});const {storefrontReady}=await import('/src/lib/storefront-ready.js');window.__opened=false;storefrontReady().then(()=>{window.__opened=true;});document.getElementById('root').textContent='ready';`);
 await expect(page.locator('#root')).toHaveText('ready');
 await page.waitForTimeout(300);
 expect(await page.evaluate(()=>window.__opened)).toBe(false);
 await page.evaluate(()=>window.__release());
 await expect.poll(()=>page.evaluate(()=>window.__opened),{timeout:3000}).toBe(true);
});

test('other pages and a missing shell open the Firebase gate at once',async({page})=>{
 await mount(page,`history.replaceState(null,'','/san-pham/gel');window.__ororaShellPromise=new Promise(()=>{});const {storefrontReady}=await import('/src/lib/storefront-ready.js');await storefrontReady();document.getElementById('root').textContent='opened';`);
 await expect(page.locator('#root')).toHaveText('opened');
});
