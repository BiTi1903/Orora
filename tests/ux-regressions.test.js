import test from "node:test";
import assert from "node:assert/strict";
import {receiptLines} from "../src/lib/order-receipt.js";
import {localizeHomeContent,translatePhrase} from "../src/lib/i18n.js";
import {policyDescription} from "../src/lib/shipping.js";
import {filterCatalog} from "../src/lib/catalog-filters.js";
import {canRequestTransfer,requiresPrepayment} from "../src/lib/payment-display.js";
import {packingSlipCollect} from "../src/lib/packing-slip.js";

test("localized automatic shipping copy follows settings while manual text stays manual",()=>{
  const home={productPolicies:[{title:"FREESHIP",content:"499k"},{title:"FREESHIP",content:"Tùy chỉnh",autoText:false}],
    translations:{ja:{productPolicies:[{title:"送料無料",content:"499,000ドン"}]}}};
  const [auto,manual]=localizeHomeContent(home,"ja").productPolicies;
  const text=translatePhrase(policyDescription(auto,{freeAbove:400000}),"ja");
  assert.match(text,/400.000/);
  assert.doesNotMatch(text,/499/);
  assert.equal(policyDescription(manual,{}),manual.content);
  assert.equal(home.productPolicies[0].autoText,undefined);
});
test("catalog search includes localized category names and accents",()=>{
  const products=[{id:"1",name:"Mist",categoryId:"white"},{id:"2",name:"Gel"}];
  for(const [name,q] of [["Trắng Da","trang da"],["Brightening","bright"],["スキンケア","スキンケア"]]){
    assert.deepEqual(filterCatalog(products,{q},[{name,id:"white"}]).map(item=>item.id),["1"]);
  }
});
test("saved receipt lists each item and discount and reflects payment",()=>{
  const order={code:"OW_DEMO",items:[{name:"White Gel",quantity:1},{name:"Mist",quantity:1}],paymentStatus:"paid",
    discount:50000, promotionCode:"TEST", shippingFee:0, totalAmount:708000, subtotal:758000};
  const lines=receiptLines(order).join("\n");
  assert.match(lines,/White Gel × 1/);
  assert.match(lines,/Mist × 1/);
  assert.match(lines,/TEST −50.000/);
  assert.match(lines,/Đã thanh toán/);
  assert.doesNotMatch(lines,/Chưa thanh toán/);
  assert.match(receiptLines(order,{},value=>translatePhrase(value,"en")).join("\n"),/Discount/);
});
test("a pending shipping quote is distinct from a final zero total",()=>{
  const order={paymentMethod:"bank_transfer",paymentStatus:"unpaid",totalAmount:0};
  assert.equal(canRequestTransfer(order),false);
  assert.equal(requiresPrepayment(order),false);
  assert.equal(packingSlipCollect(order).amount,0);
  assert.equal(requiresPrepayment({...order,totalAmount:null}),true);
  assert.equal(requiresPrepayment({...order,totalAmount:0,payos:{exception:{type:"underpaid"}}}),true);
});
