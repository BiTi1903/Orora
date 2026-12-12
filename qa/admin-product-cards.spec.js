import {test,expect} from "@playwright/test";
import {mount, render, fit} from "./fixtures";

test("mobile product management keeps price, stock, status and edits inside the row", async ({page}, testInfo)=>{
 test.skip(page.viewportSize().width>800, "Desktop uses the table");
 await mount(page,`import Products from '/src/admin/ProductsAdmin.jsx';${render("R.createElement('main',{className:'admin-main'},R.createElement(Products))")}`,{
  "lib/api.js":`export const getProducts=async()=>[{id:"mist",name:"Deodorant Mist - Bodyplex",image:"/sample.png",price:"349.000 đ",number:"01",active:true}], explainError=String, removeProduct=()=>{},saveProduct=()=>{},setProductCategory=()=>{};`,
  "hooks/useCategories.js":"export default function categories(){return {categories:[]}}",
  "admin/admin-cache.js":`export const fetchInventoryCached=async()=>({items:[{productId:"mist",quantity:2},{productId:"mist",quantity:3}]});`,
 });
 const row=page.locator(".product-table-scroll tbody tr");
 await expect(row).toContainText("Tồn thực tế · 5");
 await expect(row).toContainText("349.000");
 await expect(row.locator(".admin-badge")).toBeVisible();
 await expect(row.getByRole("button",{name:"Sửa",exact:true})).toBeVisible();
 expect(await row.locator("..").evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
 await fit(page);
 if (page.viewportSize().width===390) await page.screenshot({path:testInfo.outputPath("products.png")});
});
