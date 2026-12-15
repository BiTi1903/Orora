import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createOrderHandler, createAdminOrdersHandler } from "../server/orders.js";
import { memoryDb, response } from "./firestore-memory.js";

const env = { NEWSLETTER_SITE_ORIGIN: "https://orora.example", ORDER_ADMIN_UIDS: "owner" };
const headers = { origin: env.NEWSLETTER_SITE_ORIGIN, "content-type": "application/json", "x-forwarded-for": "192.0.2.1" };
const time = 1750000000000;

async function setup() {
  const db = memoryDb();
  const admin = createAdminOrdersHandler({ getDb: () => db, verifyToken: async () => ({ uid: "owner" }), env, clock: () => time + 100 });
  const request = async (body, auth = true) => {
    const res = response();
    await admin({ method: "POST", headers: { ...headers, ...(auth ? { authorization: "Bearer t" } : {}) }, body }, res);
    return res;
  };
  const claim = async (since = time) => {
    const res = await request({ action: "claimPackingSlips", since });
    assert.equal(res.statusCode, 200, res.body.message);
    return res.body;
  };
  return { db, request, claim };
}

test("printing requires order permissions and uses a server cutoff", async () => {
  const { request } = await setup();
  const start = { action: "startSlipPrinting" };
  assert.equal((await request(start)).body.since, time + 100);
  assert.equal((await request({action:"claimPackingSlips",since:time}, false)).statusCode, 401);
  assert.equal((await request({action:"claimPackingSlips"})).statusCode, 400);
});

test("concurrent stations drain batches once, ignoring old, cancelled, refunded and unavailable orders", async () => {
  const { db, claim } = await setup();
  const row = { status: "new", paymentMethod: "cod", paymentStatus: "unpaid", slipReadyAt: new Date(time+1), customer:{name:"A", email:"excluded"}, internalNote: "secret" };
  await db.doc("settings/packingSlip").set({senderName:"Kho 1",paper:"label"});
  for (let i=0;i<23;i++) await db.doc("orders/order"+i).set({ ...row, code:"C"+i });
  for (const extra of [{slipReadyAt:new Date(time-1)}, {status:"cancelled"}, {status:"shipping"}, {paymentStatus:"refunded"}, {paymentMethod:"bank_transfer"}, {inventory:{state:"pending_stock"}}, {paymentReview:{reason:"check"}}]) {
    await db.doc("orders/"+randomUUID()).set({...row,...extra});
  }
  const batches = await Promise.all([claim(),claim(),claim(),claim()]);
  const rows = batches.flatMap(b=>b.orders);
  assert.equal(rows.length,23);
  assert.equal(new Set(rows.map(o=>o.id)).size,23);
  assert.equal(batches[0].settings.senderName,"Kho 1");
  assert.ok(rows.every(o=>o.code && !o.internalNote && !o.customer.email));
  assert.deepEqual((await claim()).orders, []);
});

test("actual order creation queues COD immediately and transfers only once paid", async () => {
  const { db, request, claim } = await setup();
  await db.doc("products/serum").set({name:"Serum",price:"250.000đ",active:true});
  await db.doc("inventory/serum").set({quantity:100,version:1});
  await db.doc("settings/home").set({shopLinks:{ checkoutEnabled: true,paymentMethods:["bank_transfer","cod"]},shippingSettings:{enabled:true,provinces:{"79":{fee:0}}}});
  const create = createOrderHandler({getDb:()=>db,env,now:()=>time+1});
  const ids = {};
  for(const paymentMethod of ["cod","bank_transfer"]) {
    const res = response();
    const requestId = ids[paymentMethod] = randomUUID();
    await create({ method:"POST", headers, body:{requestId,productId:"serum",quantity:1,name:"Khách thử",phone:"0900000000",email:"test@example.com",provinceCode:"79",wardCode:"25747",addressDetail:"123 Nguyễn Huệ",consent:true,paymentMethod}},res);
    assert.ok(res.statusCode < 300,res.body.message);
  }
  assert.deepEqual((await claim()).orders.map(o=>o.id),[ids.cod]);
  for (const id of Object.values(ids)) {
    const res = await request({id,paymentStatus:"paid"});
    assert.equal(res.statusCode,200,res.body.message);
  }
  assert.deepEqual((await claim()).orders.map(o=>o.id),[ids.bank_transfer]);
  assert.deepEqual((await claim()).orders,[]);
});

test("a lost claim response is recoverable and only explicit confirmation marks slips printed",async()=>{
  const {db,request}=await setup();
  const id=randomUUID(), claimId=randomUUID(), ref=db.doc("orders/"+id);
  await ref.set({status:"new",paymentMethod:"cod",paymentStatus:"unpaid",slipReadyAt:new Date(time+1)});
  for(let i=0;i<2;i++){
    const result=await request({action:"claimPackingSlips",since:time,claimId});
    assert.equal(result.body.orders[0].id,id);
    assert.equal((await ref.get()).data().slipDispatchedAt,undefined);
  }
  const confirm={action:"confirmPackingSlips",claimId,ids:[id]};
  assert.equal((await request({...confirm,claimId:randomUUID()})).statusCode,409);
  assert.equal((await request(confirm)).statusCode,200);
  assert.equal((await ref.get()).data().slipConfirmed,true);
  assert.equal((await request({action:"claimPackingSlips",since:time,claimId})).body.orders.length,0);
});
