import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createAnalyticsHandler } from '../server/analytics.js';
import { analyticsDay,analyticsWindow,paidOrderSummary,analyticsPath,validAnalyticsReport } from '../src/lib/analytics.js';
import { memoryDb,response } from './firestore-memory.js';
const time=Date.parse('2026-11-09T03:00:00Z'),env={NEWSLETTER_SITE_ORIGIN:'https://orora.example',ORDER_ADMIN_UIDS:'owner'};
const headers={origin:env.NEWSLETTER_SITE_ORIGIN,'content-type':'application/json','x-forwarded-for':'192.0.2.1','user-agent':'Mozilla/5.0'};
const event=(visitorId=randomUUID(),path='/',type='page_view')=>({visitorId,eventId:randomUUID(),path,type});
function setup(user={uid:'owner'}){const db=memoryDb();const handler=createAnalyticsHandler({getDb:()=>db,verifyToken:async()=>user,env,now:()=>time});return {db,call:async(body,options={})=>{const res=response();await handler({method:body?'POST':'GET',headers:{...headers,...(!body?{authorization:'Bearer token'}:{})},body,query:{days:'7'},...options},res);return res;}};}
test('events deduplicate retries and unique daily visitors while counting product clicks and views',async()=>{
  const {db,call}=setup();const visitor=randomUUID(),first=event(visitor);await call(first);await call(first);await Promise.all([call(event(visitor,'/product/white-gel','product_click')),call(event(visitor,'/product/white-gel'))]);await call(event());
  const daily=(await db.collection('siteAnalyticsDaily').doc('2026-11-09').get()).data();assert.equal(daily.pageViews,3);assert.equal(daily.visitors,2);assert.equal(daily.productClicks,1);
  const product=(await db.collection('siteAnalyticsProducts').get()).docs[0].data();assert.equal(product.clicks,1);assert.equal(product.views,1);
  const privateData=JSON.stringify((await db.collection('siteAnalyticsVisitors').get()).docs.map(doc=>doc.data()));assert.ok(!privateData.includes(visitor));assert.ok(!privateData.includes('192.0.2.1'));
});
test('events reject admin paths, private query strings, foreign origins and malformed IDs',async()=>{
  const {call}=setup();for(const path of ['/admin','/admin/orders','/tra-cuu-don-hang?phone=0901234567','https://evil.example','/product/foo?token=secret','/product/foo%3Fphone%3D0901234567'])assert.equal((await call(event(undefined,path))).statusCode,400);
  assert.equal((await call({...event(),visitorId:'bad'})).statusCode,400);assert.equal((await call(event(),{headers:{...headers,origin:'https://evil.example'}})).statusCode,403);assert.equal((await call(event(undefined,'/','product_click'))).statusCode,400);
});
test('bots and privacy signals do not create analytics data',async()=>{
  const {db,call}=setup();for(const patch of [{'user-agent':'Googlebot'},{dnt:'1'},{'sec-gpc':'1'}])assert.equal((await call(event(),{headers:{...headers,...patch}})).body.accepted,false);
  assert.equal((await db.collection('siteAnalyticsDaily').get()).docs.length,0);
});
test('analytics reports require an allowed admin and expose aggregates rather than private order data',async()=>{
  const {db,call}=setup();await call(event(undefined,'/product/white-gel','product_click'));await db.collection('products').doc('a').set({name:'White Gel',number:1});
  await db.collection('orders').doc('paid').set({createdAt:new Date(time),paymentStatus:'paid',status:'completed',totalAmount:500000,customer:{email:'PRIVATE',phone:'0900000000'}});
  await db.collection('orders').doc('unpaid').set({createdAt:new Date(time),paymentStatus:'unpaid',status:'new',totalAmount:900000});
  await db.collection('orders').doc('cancelled').set({createdAt:new Date(time),paymentStatus:'paid',status:'cancelled',totalAmount:999999});
  await db.collection('orders').doc('quote').set({createdAt:new Date(time),paymentStatus:'paid',status:'confirmed',totalAmount:null});
  const res=await call();assert.equal(res.statusCode,200);assert.equal(res.body.series.length,7);const day=res.body.series.at(-1);assert.equal(day.paidAmount,500000);assert.equal(day.paidOrders,2);assert.equal(day.unpricedPaid,1);assert.equal(res.body.products[0].name,'White Gel');assert.equal(res.body.products[0].clicks,1);assert.ok(!JSON.stringify(res.body).includes('PRIVATE'));assert.ok(!JSON.stringify(res.body).includes('0900000000'));
  assert.equal((await call(undefined,{headers:{}})).statusCode,401);const other=setup({uid:'intruder'});assert.equal((await other.call()).statusCode,403);
});
test('analytics reports page through all matching orders instead of truncating the first page',async()=>{
  const {db,call}=setup();for(let i=0;i<505;i++)await db.collection('orders').doc(String(i).padStart(4,'0')).set({createdAt:new Date(time+i),paymentStatus:'paid',status:'completed',totalAmount:1000});
  const res=await call();assert.equal(res.body.series.at(-1).paidOrders,505);assert.equal(res.body.series.at(-1).paidAmount,505000);
});
test('Vietnam day boundaries and zero-valued paid totals are accurate',()=>{
  assert.equal(analyticsDay(Date.parse('2026-11-08T17:00:00Z')),'2026-11-09');const window=analyticsWindow(time,7);assert.equal(window.days[0],'2026-11-03');assert.equal(window.days.at(-1),'2026-11-09');
  const summary=paidOrderSummary([{createdAt:new Date(time),paymentStatus:'paid',status:'completed',totalAmount:0}],window.days);assert.equal(summary.get('2026-11-09').paidOrders,1);assert.equal(summary.get('2026-11-09').unpricedPaid,0);assert.equal(analyticsPath('/product/white-gel'),'/product/white-gel');
});
test('anonymous analytics requests are rate limited on the server',async()=>{
  const {call}=setup();for(let i=0;i<150;i++)assert.equal((await call(event())).statusCode,200);assert.equal((await call(event())).statusCode,429);
});

test('unmeasured days remain unknown instead of being reported as zero traffic',async()=>{
  const {call}=setup();let res=await call();assert.equal(res.statusCode,200);assert.equal(res.body.recordedSince,null);assert.ok(res.body.series.every(day=>day.pageViews===null&&day.visitors===null&&day.productClicks===null));
  await call(event());res=await call();assert.equal(res.body.recordedSince,'2026-11-09');assert.ok(res.body.series.slice(0,-1).every(day=>day.pageViews===null));assert.equal(res.body.series.at(-1).pageViews,1);
});
test('old product aliases aggregate into one product instead of separate rankings',async()=>{
  const {db,call}=setup();await db.collection('products').doc('gel').set({name:'White Gel',number:1,slugAliases:['first-story']});
  await call(event(undefined,'/product/first-story','product_click'));await call(event(undefined,'/product/white-gel','product_click'));
  const res=await call();assert.equal(res.body.products.length,1);assert.equal(res.body.products[0].clicks,2);assert.equal(res.body.products[0].id,'gel');
});

test('reports validate measured and unknown counters and reject incomplete financial data',async()=>{
  const {call}=setup();const report=(await call()).body;assert.equal(validAnalyticsReport(report,7),true);assert.equal(validAnalyticsReport({...report,series:report.series.slice(1)},7),false);
  assert.equal(validAnalyticsReport({...report,series:[null,...report.series.slice(1)]},7),false);assert.equal(validAnalyticsReport({...report,products:[null]},7),false);
  const invalid=structuredClone(report);invalid.series[0].paidAmount='100000';assert.equal(validAnalyticsReport(invalid,7),false);
  invalid.series[0].paidAmount=0;invalid.series[0].pageViews=-1;assert.equal(validAnalyticsReport(invalid,7),false);
});

test('analytics accepts slider ranges from one through ninety days and rejects invalid ranges',async()=>{
 const {call}=setup();
 for(const days of [1,7,14,45,90]){const res=await call(null,{query:{days:String(days)}});assert.equal(res.statusCode,200);assert.equal(res.body.series.length,days);}
 for(const days of [0,-1,91,1.5,'invalid']){const res=await call(null,{query:{days:String(days)}});assert.equal(res.statusCode,400);}
 const res=await call(null,{query:{}});assert.equal(res.body.series.length,7);
});

test('analytics retries after a mid-transaction failure without double-counting or dropping daily/product metrics',async()=>{
  const {db,call}=setup();
  const originalRunTx=db.runTransaction.bind(db);
  let failOnce=true;
  db.runTransaction=async(fn)=>{
    if(failOnce){
      failOnce=false;
      await originalRunTx(async(tx)=>{
        await fn(tx);
        throw new Error('simulated_mid_transaction_abort');
      });
    }
    return originalRunTx(fn);
  };
  const payload=event(undefined,'/product/white-gel','product_click');
  const first=await call(payload);
  assert.equal(first.statusCode,503);
  const retry=await call(payload);
  assert.equal(retry.statusCode,200);
  const duplicate=await call(payload);
  assert.equal(duplicate.statusCode,200);
  const report=(await call()).body;
  assert.equal(report.series.at(-1).productClicks,1);
  assert.equal(report.series.at(-1).visitors,1);
  assert.equal(report.products.length,1);
  assert.equal(report.products[0].clicks,1);
});

test('shopping journey counts events by device and deduplicates retries',async()=>{
  const {call}=setup();
  for(const [device,type] of [['mobile','page_view'],['desktop','add_cart'],['mobile','checkout_start'],['mobile','order_success']]){
    const data={...event(undefined,'/product/gel',type),device};
    await call(data);await call(data);
  }
  const {funnel}= (await call()).body;
  assert.deepEqual(funnel.mobile,{product_view:1,add_cart:0,checkout_start:1,order_success:1});
  assert.equal(funnel.desktop.add_cart,1);
});
test('sales report returns daily revenue with the same definition as totals and the previous period for comparison',async()=>{
  const {db,call}=setup();await call(event());
  await db.collection('orders').doc('now-paid').set({createdAt:new Date(time),paymentStatus:'paid',status:'completed',totalAmount:500000,refundedAmount:100000,product:{id:'a',name:'Gel',unitPrice:500000},quantity:1});
  await db.collection('orders').doc('now-unpaid').set({createdAt:new Date(time),paymentStatus:'unpaid',status:'new',totalAmount:200000,product:{id:'a',name:'Gel',unitPrice:200000},quantity:1});
  await db.collection('orders').doc('now-cancelled').set({createdAt:new Date(time),paymentStatus:'paid',status:'cancelled',totalAmount:900000,product:{id:'a',name:'Gel',unitPrice:900000},quantity:1});
  await db.collection('orders').doc('before').set({createdAt:new Date(time-8*86400000),paymentStatus:'paid',status:'completed',totalAmount:300000,product:{id:'a',name:'Gel',unitPrice:300000},quantity:1});
  const res=await call(undefined,{query:{days:'7',sales:'1',compare:'1'}});
  assert.equal(res.statusCode,200);
  const {daily,totals,previous}=res.body.sales;
  assert.equal(daily.length,7);
  assert.deepEqual(daily.at(-1),{day:'2026-11-09',orders:2,paidOrders:1,revenue:400000});
  assert.equal(daily.reduce((sum,day)=>sum+day.revenue,0),totals.revenue,'chart and KPI share one revenue definition');
  assert.equal(previous.revenue,300000);assert.equal(previous.orders,1);assert.equal(previous.from,'2026-10-27');assert.equal(previous.to,'2026-11-02');
  const plain=await call(undefined,{query:{days:'7',sales:'1'}});assert.equal(plain.body.sales.previous,undefined);
});

test('partial refunds match between series and salesReport; GMV, COD pending, repeat buyers, variants and offset work',async()=>{
  const {db,call}=setup();
  const yesterday=time-86400000;
  await db.collection('orders').doc('o1').set({
    createdAt:new Date(time),paymentStatus:'paid',status:'completed',totalAmount:500000,refundedAmount:100000,
    customer:{email:'vip@example.com'},
    items:[{id:'p1',name:'White Gel',optionLabel:'50ml',unitPrice:500000,quantity:1}],
  });
  await db.collection('orders').doc('o2').set({
    createdAt:new Date(time+1000),paymentStatus:'unpaid',status:'new',totalAmount:300000,
    customer:{email:'vip@example.com'},
    items:[{id:'p1',name:'White Gel',optionLabel:'30ml',unitPrice:300000,quantity:1}],
  });
  await db.collection('orders').doc('o-prev').set({
    createdAt:new Date(yesterday),paymentStatus:'paid',status:'completed',totalAmount:200000,
    customer:{email:'other@example.com'},
    items:[{id:'p1',name:'White Gel',optionLabel:'30ml',unitPrice:200000,quantity:1}],
  });
  const todayRes=await call(null,{query:{days:'1',sales:'1',compare:'1'}});
  assert.equal(todayRes.statusCode,200);
  assert.equal(todayRes.body.series[0].paidAmount,400000);
  assert.equal(todayRes.body.sales.totals.revenue,400000);
  assert.equal(todayRes.body.sales.summary.gmv,700000);
  assert.equal(todayRes.body.sales.summary.codPendingOrders,1);
  assert.equal(todayRes.body.sales.summary.codPendingAmount,300000);
  assert.equal(todayRes.body.sales.summary.uniqueBuyers,1);
  assert.equal(todayRes.body.sales.summary.repeatBuyers,1);
  assert.equal(todayRes.body.sales.summary.repeatRate,100);
  assert.equal(todayRes.body.sales.variants.length,2);
  assert.equal(todayRes.body.sales.previous.revenue,200000);
  assert.equal(todayRes.body.sales.previous.orders,1);

  const yestRes=await call(null,{query:{days:'1',offset:'1',sales:'1'}});
  assert.equal(yestRes.statusCode,200);
  assert.equal(yestRes.body.series[0].day,'2026-11-08');
  assert.equal(yestRes.body.series[0].paidAmount,200000);
});

test('returning customers count buyers who ordered before the period (within a year) or twice in it, with the previous period for comparison',async()=>{
  const {db,call}=setup();
  const day=86400000;
  const order=(id,at,email,extra={})=>db.collection('orders').doc(id).set({createdAt:new Date(at),paymentStatus:'paid',status:'completed',totalAmount:100000,customer:{email},items:[{id:'p1',name:'Gel',unitPrice:100000,quantity:1}],...extra});
  await order('old-a',time-40*day,'a@example.com');            // A từng mua 40 ngày trước → quay lại
  await order('now-a',time,'a@example.com');
  await order('now-b1',time,'B@example.com');                    // B mua 2 đơn trong kỳ → quay lại
  await order('now-b2',time+1000,'b@example.com',{paymentStatus:'unpaid'});
  await order('now-c',time,'c@example.com');                     // C mới
  await order('old-d',time-400*day,'d@example.com');             // D mua quá 1 năm trước → tính là mới
  await order('now-d',time,'d@example.com');
  await order('old-e',time-20*day,'e@example.com',{status:'cancelled'}); // đơn cũ đã hủy không tính
  await order('now-e',time,'e@example.com');
  await order('prev-a',time-10*day,'a@example.com');             // kỳ trước: A đã mua 40 ngày trước → quay lại
  await order('prev-f',time-10*day,'f@example.com');             // kỳ trước: F mới
  const res=await call(undefined,{query:{days:'7',sales:'1',compare:'1'}});
  assert.equal(res.statusCode,200);
  const {summary,previous}=res.body.sales;
  assert.equal(summary.uniqueBuyers,5);
  assert.equal(summary.returningBuyers,2);
  assert.equal(summary.newBuyers,3);
  assert.equal(summary.returningRate,40);
  assert.equal(summary.returningRevenue,200000,'A 100k + B paid 100k');
  assert.equal(summary.returningRevenueShare,40,'200k of 500k paid revenue');
  assert.equal(summary.historyChecked,true);
  assert.equal(previous.returningRate,50);
});
