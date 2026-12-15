import { HOME_FIELDS } from "../src/lib/home-fields.js";
import {createStorefrontPageHandler} from "./storefront-page.js";
import {createCatalogHandler} from './storefront-catalog.js';
import {createStorefrontStockHandler} from "./storefront-stock.js";
import {createStorefrontShellHandler} from './storefront-shell.js';
import {createShareImageHandler} from './share-image.js';
import {createSitemapHandler} from './sitemap.js';
import {createReviewHandler} from './reviews.js';

const publicKeys = new Set([...Object.values(HOME_FIELDS).flat(), "shippingSettings", "cartReminders", "translationSheet", "phraseOverrides", "heroMobileImage"]);
function publicSettings(home = {}, categories = {}) {
 const content = Object.fromEntries(Object.entries(home).filter(([key]) => publicKeys.has(key)));
 if (home.chatSettings) {
  content.chatSettings = Object.fromEntries(Object.entries(home.chatSettings).filter(([key]) => key !== "knowledge"));
 }
 return {home:content, categories:{items:categories.items || [], translationSheet:categories.translationSheet || {}}};
}

// Public read-only routes share one deployed function; each keeps its own headers.
export function createStorefrontHandler(dependencies) {
 const handlers={
  page:createStorefrontPageHandler(dependencies),
  catalog:createCatalogHandler(dependencies),
  shell:createStorefrontShellHandler(dependencies),
  // Only the two documents already readable by the public in firestore.rules.
  settings:async (req,res)=>{
   if (!["GET","HEAD"].includes(req.method)) { res.setHeader("Allow","GET, HEAD"); return res.status(405).end(); }
   try {
    const db=dependencies.getDb();
    const [home,categories]=await Promise.all(["home","productCategories"].map(id=>db.collection("settings").doc(id).get()));
    res.setHeader("Cache-Control","public, max-age=0, s-maxage=15");
    if(req.method==="HEAD")return res.status(200).end();
    return res.status(200).json(publicSettings(home.data(),categories.data()));
   } catch {
    res.setHeader("Cache-Control","no-store");
    return res.status(503).json({message:"Settings unavailable"});
   }
  },
  stock:createStorefrontStockHandler(dependencies),
  'share-image':createShareImageHandler(dependencies),
  sitemap:createSitemapHandler(dependencies),
  reviews:createReviewHandler(dependencies),
 };
 return (req,res)=>{
  const resource=req.query?.resource;
  if(typeof resource!=='string'||!Object.hasOwn(handlers,resource)){
   res.setHeader('Cache-Control','no-store');
   return res.status(404).end();
  }
  return handlers[resource](req,res);
 };
}
