import test from 'node:test';
import assert from 'node:assert/strict';
import {peekPublicProduct,setPublicCatalogSource} from '../src/lib/product-catalog-peek.js';

test('product detail peeks the loaded public catalog by route and never shows hidden products',()=>{
 setPublicCatalogSource(()=>undefined);
 assert.equal(peekPublicProduct('sua-tam'),undefined);
 const list=[{id:'a1',slug:'sua-tam',name:'Sữa tắm'},{id:'b2',slug:'an-di',name:'Ẩn',active:false}];
 setPublicCatalogSource(()=>list);
 assert.equal(peekPublicProduct('sua-tam'),list[0]);
 assert.equal(peekPublicProduct('a1'),list[0]);
 assert.equal(peekPublicProduct('an-di'),undefined);
 assert.equal(peekPublicProduct('khong-co'),undefined);
 assert.equal(peekPublicProduct(''),undefined);
 setPublicCatalogSource(null);
 assert.equal(peekPublicProduct('sua-tam'),undefined);
});
