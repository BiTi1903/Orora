import { createHash, createHmac } from 'node:crypto';
import { analyticsDay,analyticsWindow,analyticsPath,paidOrderSummary } from '../src/lib/analytics.js';
import { withProductIdentity } from '../src/lib/product-identity.js';
import { requireAdmin } from './admin-auth.js';
import { rateLimitSalt } from './request-limits.js';
const fail=(status,message)=>Object.assign(new Error(message),{publicError:true,status});
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
const digest=value=>createHash('sha256').update(value).digest('hex');
const keyed=(salt,value)=>createHmac('sha256',salt).update(value).digest('hex');
async function collect(db,req,body,time,env){
  const day=analyticsDay(time),expiresAt=new Date(time+3*86400000);
  const path=analyticsPath(body.path);
  if(!path||!uuid(body.visitorId)||!uuid(body.eventId)||!['page_view','product_click','add_cart','checkout_start','order_success'].includes(body.type)||(body.type==='product_click'&&!path.startsWith('/product/')))throw fail(400,'Sự kiện không hợp lệ.');
  const product=path.startsWith('/product/');
  const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim().slice(0,160);
  const salt=env.ANALYTICS_RATE_SALT?.trim()||rateLimitSalt(env)||'orora-analytics';
  const daily=db.collection('siteAnalyticsDaily').doc(day);
  const visitor=db.collection('siteAnalyticsVisitors').doc(keyed(salt,`${day}:${body.visitorId}`));
  const event=db.collection('siteAnalyticsEvents').doc(digest(`${day}:${body.visitorId}:${body.eventId}`));
  const limit=db.collection('siteAnalyticsLimits').doc(keyed(salt,`${day}:${ip}`));
  const metric=product?db.collection('siteAnalyticsProducts').doc(`${day}-${digest(path)}`):null;
  await db.runTransaction(async (tx) => {
    const refs = metric ? [visitor, event, limit, daily, metric] : [visitor, event, limit, daily];
    const [visitorDoc, eventDoc, limitDoc, dailyDoc, metricDoc] = await tx.getAll(...refs);
    const prior = limitDoc.data() || {}, inWindow = time >= prior.windowStart && time - prior.windowStart < 600000;
    if ((inWindow && prior.windowCount >= 150) || prior.count >= 2000) throw fail(429, 'Vui lòng thử lại sau.');
    tx.set(limit, { count: (prior.count || 0) + 1, windowStart: inWindow ? prior.windowStart : time, windowCount: inWindow ? (prior.windowCount || 0) + 1 : 1, expiresAt });
    if (eventDoc.exists) return;
    const isNewVisitor = !visitorDoc.exists;
    const isPageView = body.type === 'page_view';
    const isProductClick = body.type === 'product_click';
    tx.set(visitor, { day, expiresAt });
    tx.set(event, { day, expiresAt });
    const prevDaily = dailyDoc.data() || {};
    const device=['mobile','desktop'].includes(body.device) ? body.device : null;
    const stage=isPageView ? (product?'product_view':null) : isProductClick ? null : body.type;
    const funnelKey=device && stage ? `${device}_${stage}` : null;
    tx.set(daily, {
      ...(funnelKey ? {[funnelKey]:(prevDaily[funnelKey]||0)+1} : {}),
      day,
      pageViews: (prevDaily.pageViews || 0) + (isPageView ? 1 : 0),
      visitors: (prevDaily.visitors || 0) + (isNewVisitor ? 1 : 0),
      productClicks: (prevDaily.productClicks || 0) + (isProductClick ? 1 : 0),
    }, { merge: true });
    if (metric) {
      const prevMetric = metricDoc?.data?.() || {};
      tx.set(metric, {
        day,
        path,
        clicks: (prevMetric.clicks || 0) + (isProductClick ? 1 : 0),
        views: (prevMetric.views || 0) + (isPageView ? 1 : 0),
      }, { merge: true });
    }
  });
}
const SOURCE_LABELS={direct:'Truy cập trực tiếp',facebook:'Facebook',instagram:'Instagram',tiktok:'TikTok',zalo:'Zalo',youtube:'YouTube',google:'Google',bing:'Bing',coccoc:'Cốc Cốc',shopee:'Shopee',email:'Email ORORA'};
// Doanh thu thực nhận của một đơn: đã thanh toán, chưa hủy, trừ phần đã hoàn tiền.
function paidRevenue(order){
  if(order.paymentStatus!=='paid'||order.status==='cancelled'||!Number.isSafeInteger(order.totalAmount))return 0;
  const refunded=Number.isSafeInteger(order.refundedAmount)?order.refundedAmount:0;
  return Math.max(0,order.totalAmount-refunded);
}
function orderLines(order){
  if(Array.isArray(order.items)&&order.items.length)return order.items.map(item=>({id:item.id,name:item.name,optionLabel:item.optionLabel||item.volumeLabel||item.volume||'',unitPrice:item.unitPrice,quantity:item.quantity}));
  return order.product?[{id:order.product.id,name:order.product.name,optionLabel:order.product.optionLabel||order.product.volumeLabel||order.optionLabel||'',unitPrice:order.product.unitPrice,quantity:order.quantity}]:[];
}
function buyerKey(order){
  const email=String(order.customer?.email||'').trim().toLowerCase();
  if(email)return `e:${email}`;
  const phone=String(order.customer?.phone||'').replace(/\D+/g,'').replace(/^84/,'0');
  return phone.length>=8?`p:${phone}`:'';
}
// Báo cáo bán hàng theo sản phẩm, dung tích, mã ưu đãi, nguồn khách + tỷ lệ chuyển đổi.
// priorBuyers: tập khách đã có đơn (không hủy) trước kỳ, để tách khách quay lại / khách mới.
export function salesReport(orders,{visitors=null,productViews=new Map(),days=null,priorBuyers=null}={}){
  const live=orders.filter(order=>order.status!=='cancelled');
  const products=new Map(),variants=new Map(),promos=new Map(),sources=new Map(),buyers=new Map(),buyerRevenue=new Map();
  // Doanh thu + số đơn theo ngày đặt (giờ Việt Nam), cùng định nghĩa với tổng: dùng cho biểu đồ và sparkline.
  const daily=Array.isArray(days)?new Map(days.map(day=>[day,{day,orders:0,paidOrders:0,revenue:0}])):null;
  let revenue=0,paidOrders=0,gmv=0,codPendingAmount=0,codPendingOrders=0;
  for(const order of live){
    const amount=paidRevenue(order);
    const paid=amount>0||(order.paymentStatus==='paid'&&order.status!=='cancelled');
    const validTotal=Number.isSafeInteger(order.totalAmount)&&order.totalAmount>=0;
    const refunded=Number.isSafeInteger(order.refundedAmount)&&order.refundedAmount>0?order.refundedAmount:0;
    if(validTotal)gmv+=Math.max(0,order.totalAmount-refunded);
    if(paid){revenue+=amount;paidOrders+=1;}
    else{codPendingOrders+=1;if(validTotal)codPendingAmount+=order.totalAmount;}
    const bk=buyerKey(order);
    if(bk){buyers.set(bk,(buyers.get(bk)||0)+1);buyerRevenue.set(bk,(buyerRevenue.get(bk)||0)+amount);}
    if(daily){const time=order.createdAt?.toMillis?.()??new Date(order.createdAt).getTime();const entry=Number.isFinite(time)?daily.get(analyticsDay(time)):null;if(entry){entry.orders+=1;if(paid){entry.paidOrders+=1;entry.revenue+=amount;}}}
    const lines=orderLines(order);
    const gross=lines.reduce((sum,line)=>sum+(Number.isSafeInteger(line.unitPrice)?line.unitPrice*line.quantity:0),0);
    for(const line of lines){
      if(!line.id)continue;
      const cleanName=String(line.name||line.id).replace(/\s*\(\+\d+ sản phẩm khác\)$/,'');
      if(!products.has(line.id))products.set(line.id,{id:line.id,name:cleanName,orders:0,paidOrders:0,units:0,revenue:0,views:productViews.get(line.id)||0});
      const entry=products.get(line.id);
      entry.orders+=1;entry.units+=Number(line.quantity)||0;
      const lineValue=Number.isSafeInteger(line.unitPrice)?line.unitPrice*line.quantity:0;
      const lineRevenue=paid?(gross>0?Math.round(amount*lineValue/gross):Math.round(amount/lines.length)):0;
      // Doanh thu theo dòng: chia doanh thu thực nhận của đơn theo tỷ lệ giá trị dòng (đã gồm giảm giá, phí giao, hoàn tiền).
      if(paid){entry.paidOrders+=1;entry.revenue+=lineRevenue;}
      const opt=String(line.optionLabel||'').trim();
      if(opt){
        const vKey=`${line.id}::${opt}`;
        if(!variants.has(vKey))variants.set(vKey,{id:line.id,name:cleanName,optionLabel:opt,orders:0,units:0,revenue:0});
        const vEntry=variants.get(vKey);
        vEntry.orders+=1;vEntry.units+=Number(line.quantity)||0;vEntry.revenue+=lineRevenue;
      }
    }
    if(order.promotionCode){
      const code=String(order.promotionCode);
      if(!promos.has(code))promos.set(code,{code,orders:0,paidOrders:0,discount:0,revenue:0});
      const entry=promos.get(code);entry.orders+=1;entry.discount+=Number(order.discount)||0;if(paid){entry.paidOrders+=1;entry.revenue+=amount;}
    }
    const sourceKey=order.source?.name||'unknown';
    if(!sources.has(sourceKey))sources.set(sourceKey,{source:sourceKey,label:sourceKey==='unknown'?'Chưa ghi nhận (đơn trước khi có tính năng)':SOURCE_LABELS[sourceKey]||sourceKey,orders:0,paidOrders:0,revenue:0,campaigns:new Set()});
    const src=sources.get(sourceKey);src.orders+=1;if(paid){src.paidOrders+=1;src.revenue+=amount;}if(order.source?.campaign)src.campaigns.add(order.source.campaign);
  }
  for(const [id,views] of productViews)if(!products.has(id)&&views>0)products.set(id,{id,name:id,orders:0,paidOrders:0,units:0,revenue:0,views});
  const rate=(part,whole)=>whole>0?Math.round(part/whole*10000)/100:null;
  const uniqueBuyers=buyers.size;
  const repeatBuyers=[...buyers.values()].filter(count=>count>=2).length;
  // Khách quay lại = khách trong kỳ đã từng có đơn trước kỳ (trong lịch sử đã quét) hoặc đặt từ 2 đơn trong kỳ.
  const returning=[...buyers.keys()].filter(key=>priorBuyers?.has(key)||buyers.get(key)>=2);
  const returningRevenue=returning.reduce((sum,key)=>sum+(buyerRevenue.get(key)||0),0);
  return {
    totals:{orders:live.length,cancelled:orders.length-live.length,paidOrders,revenue,averageOrder:paidOrders?Math.round(revenue/paidOrders):0,visitors,conversion:rate(live.length,visitors)},
    summary:{gmv,codPendingAmount,codPendingOrders,uniqueBuyers,repeatBuyers,repeatRate:rate(repeatBuyers,uniqueBuyers),returningBuyers:returning.length,newBuyers:uniqueBuyers-returning.length,returningRate:rate(returning.length,uniqueBuyers),returningRevenue,returningRevenueShare:rate(returningRevenue,revenue),historyChecked:Boolean(priorBuyers)},
    products:[...products.values()].map(entry=>({...entry,conversion:rate(entry.orders,entry.views)})).sort((a,b)=>b.revenue-a.revenue||b.orders-a.orders||b.views-a.views).slice(0,50),
    variants:[...variants.values()].sort((a,b)=>b.revenue-a.revenue||b.units-a.units).slice(0,50),
    promotions:[...promos.values()].sort((a,b)=>b.revenue-a.revenue||b.orders-a.orders),
    sources:[...sources.values()].map(({campaigns,...entry})=>({...entry,campaigns:[...campaigns].slice(0,10),share:rate(entry.revenue,revenue)})).sort((a,b)=>b.revenue-a.revenue||b.orders-a.orders),
    ...(daily?{daily:[...daily.values()]}:{}),
  };
}
async function scanOrders(db,start,end,fields){
  const orders=[];let cursor=null,read=0;
  do{
    let query=db.collection('orders').select(...fields).where('createdAt','>=',new Date(start)).where('createdAt','<',new Date(end)).orderBy('createdAt','asc').limit(500);
    if(cursor)query=query.startAfter(cursor);
    const batch=await query.get();read+=batch.docs.length;
    orders.push(...batch.docs.map(doc=>doc.data()));
    if(orders.length>10000)throw fail(422,'Có nhiều đơn hàng, vui lòng chọn khoảng thời gian ngắn hơn.');
    cursor=batch.docs.length===500?batch.docs.at(-1):null;
  }while(cursor);
  return {orders,read};
}
// Lịch sử mua trước kỳ (365 ngày) để biết khách nào đã từng mua. Chỉ đọc 3 trường; dừng ở 30.000 đơn.
const HISTORY_MS=365*86400000;
async function buyerHistory(db,start,end){
  const entries=[];let cursor=null,read=0,truncated=false;
  do{
    let query=db.collection('orders').select('createdAt','status','customer').where('createdAt','>=',new Date(start)).where('createdAt','<',new Date(end)).orderBy('createdAt','asc').limit(500);
    if(cursor)query=query.startAfter(cursor);
    const batch=await query.get();read+=batch.docs.length;
    for(const doc of batch.docs){
      const order=doc.data();if(order.status==='cancelled')continue;
      const key=buyerKey(order);const time=order.createdAt?.toMillis?.()??new Date(order.createdAt).getTime();
      if(key&&Number.isFinite(time))entries.push([key,time]);
    }
    cursor=batch.docs.length===500?batch.docs.at(-1):null;
    if(read>=30000&&cursor){truncated=true;cursor=null;}
  }while(cursor);
  return {entries,read,truncated};
}
const priorSet=(entries,from,to)=>new Set(entries.filter(([,time])=>time>=from&&time<to).map(([key])=>key));
const SALES_FIELDS=['createdAt','status','paymentStatus','totalAmount','refundedAmount','items','product','quantity','optionLabel','promotionCode','discount','source','paymentMethod','customer'];
// Tổng của kỳ liền trước (cùng số ngày) để hiện % thay đổi.
async function previousTotals(db,time,days,recordedSince,offset=0,history=null){
  const window=analyticsWindow(time,days,offset+days);
  const [daily,{orders,read}]=await Promise.all([
    db.collection('siteAnalyticsDaily').where('day','>=',window.days[0]).where('day','<=',window.days.at(-1)).limit(91).get(),
    scanOrders(db,window.start,window.end,SALES_FIELDS),
  ]);
  const measured=Boolean(recordedSince&&window.days.at(-1)>=recordedSince);
  const sum=key=>daily.docs.reduce((total,doc)=>total+(Number(doc.data()[key])||0),0);
  const visitors=measured?sum('visitors'):null;
  const prior=history?await history:null;
  const {totals,summary}=salesReport(orders,{visitors,priorBuyers:prior?priorSet(prior.entries,window.start-HISTORY_MS,window.start):null});
  return {totals:{...totals,returningRate:prior?summary.returningRate:null,pageViews:measured?sum('pageViews'):null,productClicks:measured?sum('productClicks'):null},read:read+daily.docs.length,from:window.days[0],to:window.days.at(-1)};
}
async function report(db,time,days,{sales=false,compare=false,offset=0}={}){
  const window=analyticsWindow(time,days,offset);
  const [daily,metrics,catalog,first]=await Promise.all([
    db.collection('siteAnalyticsDaily').where('day','>=',window.days[0]).where('day','<=',window.days.at(-1)).limit(91).get(),
    db.collection('siteAnalyticsProducts').where('day','>=',window.days[0]).where('day','<=',window.days.at(-1)).limit(10001).get(),
    db.collection('products').select('name','number','publicId','slug','slugAliases','canonicalSlug').limit(2000).get(),db.collection('siteAnalyticsDaily').orderBy('day','asc').limit(1).get(),
  ]);
  if(metrics.docs.length>10000)throw fail(422,'Có nhiều dữ liệu, vui lòng chọn khoảng thời gian ngắn hơn.');
  let documentsRead=daily.docs.length+metrics.docs.length+catalog.docs.length+first.docs.length;
  const visits=new Map(daily.docs.map(doc=>[doc.data().day,doc.data()]));
  const untrackedDays=window.days.filter(day=>visits.get(day)?.revenueTracked!==true);
  const paid=new Map(window.days.map(day=>{
    const entry=visits.get(day)||{};
    if(entry.revenueTracked===true){
      return [day,{
        paidAmount:Number.isSafeInteger(entry.paidAmount)&&entry.paidAmount>=0?entry.paidAmount:0,
        paidOrders:Number.isSafeInteger(entry.paidOrders)&&entry.paidOrders>=0?entry.paidOrders:0,
        unpricedPaid:Number.isSafeInteger(entry.unpricedPaid)&&entry.unpricedPaid>=0?entry.unpricedPaid:0,
      }];
    }
    return [day,{paidAmount:0,paidOrders:0,unpricedPaid:0}];
  }));
  if(untrackedDays.length){
    const ranges=[];
    for(const day of untrackedDays){
      const start=new Date(`${day}T00:00:00+07:00`).getTime(),end=start+86400000;
      const last=ranges.at(-1);
      if(last?.end===start)last.end=end;
      else ranges.push({start,end});
    }
    const orders=[];
    for(const {start,end} of ranges){
      const batch=await scanOrders(db,start,end,['createdAt','paymentStatus','status','totalAmount','refundedAmount']);
      documentsRead+=batch.read;
      orders.push(...batch.orders);
    }
    const scanned=paidOrderSummary(orders,untrackedDays);
    for(const day of untrackedDays)paid.set(day,scanned.get(day));
  }
  const recordedSince=first.docs[0]?.data().day||null;
  const series=window.days.map(day=>{
    const measured=Boolean(recordedSince&&day>=recordedSince);
    return {day,pageViews:measured?(visits.get(day)?.pageViews||0):null,visitors:measured?(visits.get(day)?.visitors||0):null,productClicks:measured?(visits.get(day)?.productClicks||0):null,...paid.get(day)};
  });
  const products=withProductIdentity(catalog.docs.map(doc=>({...doc.data(),id:doc.id})));
  const routes=new Map();
  const bind=(route,product)=>{if(typeof route==='string'&&route&&!routes.has(route))routes.set(route,product);};
  for(const product of products)bind(product.id,product);
  for(const product of products)for(const alias of [product.slug,...(Array.isArray(product.slugAliases)?product.slugAliases:[])])bind(alias,product);
  for(const product of products)bind(product.canonicalSlug,product);
  for(const product of products){bind(product.publicId,product);bind(String(product.publicId||'').padStart(2,'0'),product);}
  const ranking=new Map();
  for(const doc of metrics.docs){const metric=doc.data();let route;try{route=decodeURIComponent(metric.path.slice(9));}catch{continue;}const product=routes.get(route);const key=product?.id||metric.path;if(!ranking.has(key))ranking.set(key,{id:product?.id||null,name:product?.name||route,path:metric.path,clicks:0,views:0});const entry=ranking.get(key);entry.clicks+=metric.clicks||0;entry.views+=metric.views||0;}
  const funnel={};
  for(const device of ['mobile','desktop']){
    funnel[device]={};
    for(const stage of ['product_view','add_cart','checkout_start','order_success']){
      const key=device+'_'+stage;
      funnel[device][stage]=[...visits.values()].reduce((sum,day)=>sum+(day[key]||0),0);
    }
  }
  let salesData;
  if(sales){
    const start=new Date(`${window.days[0]}T00:00:00+07:00`).getTime(),end=new Date(`${window.days.at(-1)}T00:00:00+07:00`).getTime()+86400000;
    // Một lần quét lịch sử dùng cho cả kỳ này và kỳ trước.
    const history=buyerHistory(db,start-HISTORY_MS-(compare?days*86400000:0),start);
    const [{orders,read},previous,past]=await Promise.all([scanOrders(db,start,end,SALES_FIELDS),compare?previousTotals(db,time,days,recordedSince,offset,history):null,history]);
    documentsRead+=read+(previous?.read||0)+past.read;
    const visitorsTotal=recordedSince?series.reduce((sum,day)=>sum+(day.visitors||0),0):null;
    salesData=salesReport(orders,{visitors:visitorsTotal,days:window.days,priorBuyers:priorSet(past.entries,start-HISTORY_MS,start),productViews:new Map([...ranking.values()].filter(item=>item.id).map(item=>[item.id,item.views]))});
    if(previous)salesData.previous={...previous.totals,from:previous.from,to:previous.to};
    if(past.truncated)salesData.summary.historyTruncated=true;
  }
  return {series,funnel,documentsRead,products:[...ranking.values()].sort((a,b)=>b.clicks-a.clicks||b.views-a.views).slice(0,20),recordedSince,updatedAt:time,...(salesData?{sales:salesData}:{})};
}
export function createAnalyticsHandler({getDb,verifyToken,env=process.env,now=()=>Date.now()}){
  return async(req,res)=>{
    res.setHeader('Cache-Control','no-store, private');
    res.setHeader('X-Robots-Tag','noindex, nofollow');
    try{
      if(req.method==='POST'){
        if(req.headers.origin!==new URL(env.NEWSLETTER_SITE_ORIGIN||'https://ororavn.com').origin)throw fail(403,'Nguồn truy cập không hợp lệ.');
        if(!String(req.headers['content-type']||'').startsWith('application/json'))throw fail(415,'Chỉ nhận JSON.');
        if(Number(req.headers['content-length']||0)>2000)throw fail(413,'Nội dung quá dài.');
        let body;try{body=typeof req.body==='string'?JSON.parse(req.body):req.body;}catch{throw fail(400,'Dữ liệu không hợp lệ.');}
        if(!body||Buffer.byteLength(JSON.stringify(body))>2000)throw fail(400,'Dữ liệu không hợp lệ.');
        if(req.headers.dnt==='1'||req.headers['sec-gpc']==='1'||/bot|crawler|spider|headless/i.test(req.headers['user-agent']||''))return res.status(200).json({accepted:false});
        await collect(getDb(),req,body,now(),env);return res.status(200).json({accepted:true});
      }
      if(req.method!=='GET'){res.setHeader('Allow','GET, POST');throw fail(405,'Phương thức không được hỗ trợ.');}
      await requireAdmin(req,{verifyToken,getDb,env,primaryEnvKey:'ORDER_ADMIN_UIDS',deniedMessage:'Tài khoản chưa được cấp quyền xem thống kê.'});
      const days=Number(req.query?.days||7);if(!Number.isInteger(days)||days<1||days>90)throw fail(400,'Chọn khoảng từ 1 đến 90 ngày.');
      const offset=req.query?.offset==null||req.query?.offset===''?0:Number(req.query.offset);
      if(!Number.isInteger(offset)||offset<0||offset>90)throw fail(400,'Khoảng lùi ngày không hợp lệ.');
      return res.status(200).json(await report(getDb(),now(),days,{sales:req.query?.sales==='1',compare:req.query?.compare==='1',offset}));
    }catch(error){return res.status(error.publicError?error.status:503).json({message:error.publicError?error.message:'Chưa tải được thống kê. Vui lòng thử lại sau.'});}
  };
}
