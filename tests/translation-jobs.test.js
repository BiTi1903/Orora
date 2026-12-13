import test from "node:test";
import assert from "node:assert/strict";
import {memoryDb,response} from "./firestore-memory.js";
import {processTranslations,translateDocument,translationRequest} from "../server/translation-jobs.js";
import {exactTranslation,localizeHomeContent,localizeProduct,translatePhrase} from "../src/lib/i18n.js";
import {translationRows} from "../src/lib/translation-rows.js";
import {ORDER_TRACKING_FIELDS} from "../src/lib/order-tracking-copy.js";
import {REVIEW_PAGE_COPY} from "../src/lib/review-copy.js";
import {CHECKOUT_COPY,CHECKOUT_RECEIPT_COPY} from "../src/lib/checkout-presentation.js";

const env = {OPENAI_API_KEY:"test-only"};
const key = (...parts)=>JSON.stringify(parts);
const reply = items=>({ok:true,json:async()=>({status:"completed",output:[
  {type:"message",content:[{type:"output_text",text:JSON.stringify({items})}]},
]})});

test("first pass fills only missing languages in all scopes and subsequent passes do no work",async()=>{
  const db=memoryDb();
  await db.doc("settings/home").set({
    heroTitle:"Về Orora",translationSheet:{[key("home","heroTitle")]:{vi:"Về Orora",en:"Our brand"}},
    reviews:[{name:"Customer",text:"Bao bì xinh. Mình đã mua tặng bạn thân."}],
    chatSettings:{knowledge:"private"},navStyles:{surfaces:{fontBody:"Arial"}},
    productDetailStyles:{purchaseOptions:{bankName:"bank",bankAccountName:"private",bankTransferNote:"{{code}}"}}});
  await db.doc("settings/productCategories").set({items:[{id:"a",name:"Dưỡng Da"}]});
  await db.doc("products/1").set({lookbook:{title:"Cảm nhận chân thực"},volumeOptions:[{label:"150ml"}]});
  const result=await processTranslations({db,env:{}});
  assert.equal(result.saved,7);
  assert.equal(result.failed,false);
  const home=(await db.doc("settings/home").get()).data();
  assert.equal(translationRows("home",home).length,2);
  assert.equal(localizeHomeContent(home,"en").heroTitle,"Our brand");
  assert.equal(localizeHomeContent(home,"ja").heroTitle,"Ororaについて");
  assert.equal(localizeHomeContent(home,"ja").reviews[0].name,"Customer");
  assert.match(localizeHomeContent(home,"ja").reviews[0].text,/パッケージ/);
  assert.equal(localizeProduct({id:"1",...(await db.doc("products/1").get()).data()},"ja").lookbook.title,"肌で感じる");
  assert.equal((await processTranslations({db})).idle,true);
});

test("only storefront copy reaches the provider and manual edits win while it is running",async()=>{
  const db=memoryDb(), ref=db.doc("products/p");
  const description="Nội dung vừa nhập {{code}}";
  const source={description,story:"Câu chuyện mới",slug:"private",productReviews:[{text:"private"}],
    translationSheet:{[key("p","description")]:{vi:description,en:"Approved {{code}}"}}};
  await ref.set(source);
  let payload;
  const result=await translateDocument({db,id:"p",env,fetchImpl:async(_,options)=>{
    payload=JSON.parse(options.body);
    await ref.set({...source,story:"Đã đổi nội dung",translationSheet:{
      [key("p","description")]:{vi:description,en:"Approved {{code}}",ja:"手動 {{code}}"},
    }});
    return reply([{id:0,ja:"自動 {{code}}",en:""},{id:1,en:"Story",ja:"物語"}]);
  }});
  assert.equal(payload.store,false);
  assert.ok(!payload.input.includes("private"));
  assert.deepEqual(JSON.parse(payload.input)[0].languages,["ja"]);
  assert.equal(result.saved,0);
  const latest=(await ref.get()).data();
  assert.equal(latest.translationSheet[key("p","description")].ja,"手動 {{code}}");
  assert.equal(latest.translationSheet[key("p","story")],undefined);
});

test("invalid variables and numbers never reach customers, valid languages persist and retries are bounded",async()=>{
  const db=memoryDb(), ref=db.doc("products/p");
  await ref.set({description:"Ưu đãi 20% cho {{name}}"});
  let clock=100, calls=0;
  const run=()=>processTranslations({db,env,now:()=>clock,fetchImpl:async()=>{
    calls++;
    return reply([{id:0,en:"20% off for {{name}}",ja:"30%オフ"}]);
  }});
  await run();
  const row=translationRows("p",(await ref.get()).data())[0];
  assert.equal(row.en,"20% off for {{name}}");
  assert.equal(row.ja,"");
  for(let i=0;i<6;i++){clock+=300000;await run();}
  assert.equal(calls,4);
});

test("saving during a translation keeps the newer revision queued, duplicate workers and paused queues are idle",async()=>{
  const db=memoryDb(),q=db.doc("settings/translationQueue");
  await db.doc("products/p").set({description:"Một sản phẩm hoàn toàn mới"});
  await q.set({enabled:false,version:1,work:{"doc:p":"v1"}});
  assert.equal((await processTranslations({db})).idle,true);
  await q.set({enabled:true},{merge:true});
  const result=await processTranslations({db,env,fetchImpl:async()=>{
    const duplicate=await processTranslations({db,env});
    if (!duplicate.idle) throw Error("duplicate");
    await q.set({work:{"doc:p":"v2"}},{merge:true});
    return reply([{id:0,en:"A new product",ja:"新商品"}]);
  }});
  assert.equal(result.saved,2);
  assert.equal((await q.get()).data().work["doc:p"],"v2");
});

test("admin translation endpoint denies unauthenticated users and order-only operators",async()=>{
  const db=memoryDb();
  for(const token of ["","Bearer orders"]) {
    const res=response();
    await translationRequest({method:"POST",headers:{authorization:token}},res,{
      env:{ORDER_ADMIN_UIDS:"orders"},getDb:()=>db,verifyToken:async()=>({uid:"orders"})});
    assert.equal(res.statusCode,token?403:401);
    assert.equal((await db.doc("settings/translationQueue").get()).exists,false);
  }
});

test("shipping offer preserves configured amounts in both languages",()=>{
  for(const lang of ["en","ja"]) {
    const text=translatePhrase("Miễn phí giao hàng cho đơn trên 450.000 đ tại khu vực được hỗ trợ.",lang);
    assert.match(text,/450.000 đ/);
    assert.doesNotMatch(text,/Miễn phí/);
  }
});

test("default tracking, review and receipt labels have both translations and keep template variables",()=>{
  const labels=[...ORDER_TRACKING_FIELDS.map(([, ,value])=>value),...Object.values(REVIEW_PAGE_COPY),...Object.values(CHECKOUT_COPY),
    ...Object.entries(CHECKOUT_RECEIPT_COPY).filter(([key])=>key!=="bankTransferNote").map(([,value])=>value)];
  const variables=value=>(value.match(/\{+\w+\}+/g)||[]).sort();
  for (const label of labels) {
    if (typeof label !== "string" || !/[À-ỹ]/u.test(label)) continue;
    for(const lang of ["en","ja"]) {
      const result=exactTranslation(label,lang);
      assert.ok(result,lang+" "+label);
      assert.deepEqual(variables(result),variables(label),lang+" "+label);
    }
  }
});

test("translation rejects changes to units and discount types even with identical digits",async()=>{
 const db=memoryDb();
 await db.doc('products/p').set({description:'Bộ dưỡng 100 g, giảm 15%.'});
 const result=await translateDocument({db,id:'p',env,fetchImpl:async()=>reply([{id:0,en:'Set 100 ml, save 15%',ja:'100g、15円引き'}])});
 assert.equal(result.saved,0);
 assert.equal(result.failed,true);
});
test("caption migration fills known assets once without publishing hidden text or replacing edits",async()=>{
 const db=memoryDb(),ref=db.doc('products/first-story');
 await ref.set({detailSections:[{id:'img',image:'https://example.org/iro067fnnoadi3qqpivt.webp',showText:false,content:'Hidden text'}]});
 await processTranslations({db,env:{}});
 const item=(await ref.get()).data();
 assert.equal(translationRows('first-story',item).length,1);
 assert.match(localizeProduct({...item,id:'first-story'},'en').detailSections[0].imageAlt,/perspiration/);
 item.detailSections[0].imageAlt='Manual edit';
 await ref.set(item);
 await processTranslations({db,env:{}});
 assert.equal((await ref.get()).data().detailSections[0].imageAlt,'Manual edit');
});
