import test from "node:test";
import assert from "node:assert/strict";
import { memoryDb } from "./firestore-memory.js";
import { correctPublishedCatalog } from "../server/catalog-corrections.js";

test("published sizes keep stock IDs, archive original choices and never overwrite a later admin save", async () => {
  const db = memoryDb();
  const ref = db.doc("products/first-story");
  const options = [
    { id: "2a935d05-7be6-4384-92f0-0efc83295dac", label: "180ml", price: "" },
    { id: "5c1b22c2-8c3e-4795-89c8-3421a3ee5107", label: "220ml", price: "600.000đ" },
  ];
  await ref.set({slug:"deodorant-mist-bodyplex",image:"/nnbm2njwrirquwh8beqw.png",price:"349.000đ",volumeOptions:options});
  const gel = db.doc("products/second-story");
  await gel.set({slug:"white-gel-bodyplex",image:"/qohj4ltna8rdl390atyp.png",volumeOptions:[{id:"f006aea6-5c95-48f8-b427-c4a8b1d17d57",label:"150ml"}]});
  await correctPublishedCatalog(db);
  assert.deepEqual((await ref.get()).data().volumeOptions,[{...options[0],label:"40 mL"}]);
  assert.equal((await gel.get()).data().volumeOptions[0].label,"100 g");
  assert.deepEqual((await db.doc("jobLocks/due").get()).data().previousOptions["first-story"],options);
  await ref.set({volumeOptions:options},{merge:true});
  await correctPublishedCatalog(db);
  assert.deepEqual((await ref.get()).data().volumeOptions,options);
});

test("edits the Japanese default only, preserving existing manual copy and unrelated product sizes", async () => {
  const db = memoryDb();
  const key = JSON.stringify(["home","productDetailStyles","informationTabs","labels","description"]);
  const home = db.doc("settings/home");
  await home.set({translationSheet:{[key]:{vi:"Chi Tiết",en:"Details",ja:"Details"},other:{ja:"手動"}}});
  const product = db.doc("products/first-story");
  await product.set({volumeOptions:[{label:"50 mL"}],detailSections:[
    {image:"/iro067fnnoadi3qqpivt.webp",imageAlt:"Mist"},
    {image:"/custom.webp",imageAlt:"Custom"},
  ]});
  await correctPublishedCatalog(db);
  const doc = (await product.get()).data();
  assert.equal(doc.volumeOptions[0].label,"50 mL");
  assert.equal(doc.detailSections[0].vietnameseArtwork,true);
  assert.equal(doc.detailSections[1].vietnameseArtwork,undefined);
  assert.deepEqual((await home.get()).data().translationSheet,{[key]:{vi:"Chi Tiết",en:"Details",ja:"商品詳細"},other:{ja:"手動"}});
});
