import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createStorefrontHandler} from '../server/storefront.js';
import {memoryDb,response} from './firestore-memory.js';
const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'));
const reply=()=>{const res=response();res.end=res.send;return res;};

test('deployment stays within the Hobby function limit and preserves all public API URLs',()=>{
 const files=readdirSync(new URL('../api',import.meta.url),{recursive:true}).filter(name=>/\.(?:js|mjs|cjs|ts)$/.test(name));
 assert.equal(files.length,11);
 assert.ok(files.length<=12,'Vercel Hobby allows at most 12 functions');
 const routes={'/api/storefront-shell':'shell','/api/share-image':'share-image','/api/sitemap':'sitemap','/sitemap.xml':'sitemap'};
 for(const [source,resource] of Object.entries(routes))assert.equal(config.rewrites.find(rule=>rule.source===source)?.destination,`/api/storefront/${resource}`);
 for(const file of ['sitemap.js','share-image.js','storefront-shell.js'])assert.ok(!files.includes(file),'old entries must not deploy as additional functions');
 assert.ok(files.includes('storefront/[resource].js'));
});

test('merged public function keeps shell JSON, hero redirect and sitemap XML separate',async()=>{
 const db=memoryDb();await db.collection('settings').doc('home').set({heroTitle:'ORORA',heroImage:'/hero-current.jpg',privateField:'never-public'});await db.collection('products').doc('gel').set({name:'White Gel',active:true});
 const handler=createStorefrontHandler({getDb:()=>db});
 const shell=reply();await handler({method:'GET',query:{resource:'shell'}},shell);assert.equal(shell.statusCode,200);assert.equal(shell.body.content.heroTitle,'ORORA');assert.ok(!JSON.stringify(shell.body).includes('never-public'));assert.match(shell.headers['Content-Type'],/application\/json/);
 const settings=reply();await handler({method:'GET',query:{resource:'settings'}},settings);
 assert.equal(settings.statusCode,200);
 assert.equal(settings.body.home.heroTitle,'ORORA');
 assert.ok(!JSON.stringify(settings.body).includes('never-public'));
 const image=reply();await handler({method:'GET',query:{resource:'share-image',v:'hero-1'}},image);assert.equal(image.statusCode,302);assert.equal(image.headers.Location,'https://ororavn.com/hero-current.jpg');
 const sitemap=reply();await handler({method:'GET',query:{resource:'sitemap'}},sitemap);assert.equal(sitemap.statusCode,200);assert.match(sitemap.headers['Content-Type'],/application\/xml/);assert.match(sitemap.body,/white-gel/);
 for(const resource of ['shell','settings','share-image','sitemap']){const res=reply();await handler({method:'POST',query:{resource}},res);assert.equal(res.statusCode,405);assert.equal(res.headers.Allow,'GET, HEAD');}
});

test('merged function rejects unknown routes before reading the database and supports HEAD',async()=>{
 let reads=0;const db=memoryDb(),handler=createStorefrontHandler({getDb:()=>{reads++;return db;}});
 for(const resource of [undefined,'orders','constructor','__proto__',['sitemap','shell']]){const res=reply();await handler({method:'GET',query:{resource}},res);assert.equal(res.statusCode,404);}
 assert.equal(reads,0);
 for(const resource of ['shell','settings','share-image','sitemap']){const res=reply();await handler({method:'HEAD',query:{resource}},res);assert.ok([200,302].includes(res.statusCode));assert.ok(!res.body);}
});

test('public catalog omits hidden products and unpublished reviews',async()=>{
 const db=memoryDb();
 await db.collection('products').doc('one').set({name:'Visible',productReviews:[{name:'Draft',text:'private',published:false}]});
 await db.collection('products').doc('two').set({name:'Unlisted',active:false});
 const res=reply();
 await createStorefrontHandler({getDb:()=>db})({method:'GET',query:{resource:'catalog'}},res);
 assert.equal(res.statusCode,200);assert.deepEqual(res.body.products.map(item=>item.id),['one']);assert.deepEqual(res.body.products[0].productReviews,[]);
});

test('HTML link previews include escaped localized product copy and direct images before JavaScript runs',async()=>{
 const db=memoryDb();
 await db.collection("settings").doc("home").set({heroImage:"/hero.jpg"});
 await db.collection("products").doc("gel").set({name:"Gel",image:"/gel.jpg",translations:{en:{name:'Gel & care',description:'Clean <soft> skin'}}});
 await db.collection("products").doc("hidden").set({active:false,name:"Private clip",image:"/secret.jpg"});
 const handler=createStorefrontHandler({getDb:()=>db,loadTemplate:async()=>readFileSync(new URL('../index.html',import.meta.url),'utf8')});
 const result=reply();
 await handler({method:'GET',query:{resource:'page',shareLang:'en',shareSlug:'gel'}},result);
 assert.equal(result.statusCode,200);
 assert.match(result.body,/<html lang="en">/);
 assert.doesNotMatch(result.body,/property="fb:app_id"/);
 assert.match(result.body,/<div id="root"><noscript><main><h1>Gel &amp; care<\/h1>/);
 assert.match(result.body,/<meta property="og:description" content="Clean &lt;soft&gt; skin">/);
 assert.match(result.body,/<meta property="og:image" content="https:\/\/ororavn.com\/gel.jpg">/);
 assert.match(result.body,/<meta property="og:url" content="https:\/\/ororavn.com\/en\/product\/gel">/);
 assert.equal((result.body.match(/property="og:image"/g)||[]).length,1);
 const home=reply();await handler({method:'GET',query:{resource:'page',shareLang:'jp',page:'2'}},home);
 assert.equal(home.statusCode,200);assert.match(home.body,/<meta property="og:image" content="https:\/\/ororavn.com\/hero.jpg">/);
 const missing=reply();await handler({method:'GET',query:{resource:'page',shareSlug:'hidden'}},missing);
 assert.equal(missing.statusCode,404);assert.doesNotMatch(missing.body,/Private clip|secret.jpg/);
});

test('chat previews find the direct JPEG and its dimensions at the start of a partial HTML fetch', async () => {
 const db=memoryDb();
 const image='https://res.cloudinary.com/scnlgcq3/image/upload/f_auto,q_auto,w_1200/v123/demo/gel.png';
 await db.collection('settings').doc('home').set({heroImage:image,shopLinks:{facebookAppId:'123456789012345'}});
 await db.collection('products').doc('gel').set({name:'Gel',image});
 const handler=createStorefrontHandler({getDb:()=>db,loadTemplate:async()=>readFileSync(new URL('../index.html',import.meta.url),'utf8')});
 for(const shareSlug of [undefined,'gel']){
  const res=reply();await handler({method:'GET',query:{resource:'page',shareSlug}},res);
  const head=res.body.slice(0,2000);
  assert.match(head,/<meta property="og:image" content="https:\/\/ororavn.com\/share-images\/v123\/demo\/gel.jpg">/);
  assert.match(head,/<meta property="fb:app_id" content="123456789012345">/);
  assert.match(head,/<meta property="og:image:type" content="image\/jpeg">/);
  assert.match(head,/<meta property="og:image:width" content="1200">/);
  assert.match(head,/<meta property="og:image:height" content="630">/);
 }
});
