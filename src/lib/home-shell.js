import {heroImageSources} from './image-cdn.js';
import {resolveHomeSectionOrder, sectionIsEnabled} from './page-sections.js';
const KEYS=['heroImage','heroImageMobile','heroMobileImage','heroChip1','heroChip2','heroChip3','heroGlassCards','heroEyebrow','heroTitle','heroSeoHeading','heroDescription','heroRotator','heroRotatorPrefix','heroRotatorSuffix','heroButtonText','heroButtonLink','heroRingText','heroScrollText','heroStyles','shopButtonText','shopButtonLink','navLogo','navLinks','navStyles','marqueeWords','marqueeStyles','sectionVisibility','translations','phraseOverrides'];

// Only include public presentation fields needed to lay out the path to #shop.
// Keep shipping, checkout and other operational settings in the live read.
const sectionFields = {
 about: ['aboutBuilder','aboutStyles','storyTitle','storyLabel','storyHighlight','storyText','storyImages','storyImage','storyStats'],
 productneeds: ['productNeeds'],
 collection: ['collectionTitle','collectionLabel','collectionHighlight','collectionStyles','productCardStyles'],
 lookbook: ['lookbook'],
 philosophy: ['philosophyLabel','philosophyBody','philosophyText','philosophyStyles','philosophyAccentCount'],
 features: ['features','featuresStyles','featuresLabel','featuresTitle'],
 reviews: ['reviews','testimonialsStyles','testimonialsLabel','testimonialsTitle','testimonialsHighlight','testimonialsTitleEnd'],
 newsletter: ['newsletterStyles','newsletterTitle','newsletterHighlight','newsletterText','newsletterPlaceholder','newsletterButton','newsletterConsent'],
};
function pickShellTranslationSheet(sheet, keys){
 if(!sheet||typeof sheet!=='object')return undefined;
 const picked={};
 let count=0;
 for(const [key,value] of Object.entries(sheet)){
  try{
   const path=JSON.parse(key);
   if(Array.isArray(path)&&path[0]==='home'&&keys.has(path[1])){
    picked[key]=value;
    count++;
   }
  }catch{
   // Ignore malformed keys
  }
 }
 return count?picked:undefined;
}
export function publicHomeShell(home={}){
 const order = resolveHomeSectionOrder(home.homeSectionOrder, home.lookbook?.homePlacement);
 const shellSections = sectionIsEnabled(home,'collection')
   ? order.slice(0, order.indexOf('collection') + 1).filter(key => sectionIsEnabled(home,key))
   : [];
 const keys = new Set([...KEYS,'productDetailStyles','detailLabels', ...shellSections.flatMap(key => sectionFields[key])]);
 const content = {homeSectionOrder: order, shellSections};
 for (const key of keys) if (home[key] !== undefined) content[key] = home[key];
 const shellSheet=pickShellTranslationSheet(home.translationSheet, keys);
 if(shellSheet)content.translationSheet=shellSheet;
 return {content,images:home.sectionVisibility?.hero===false?{desktop:null,mobile:null}:heroImageSources(content)};
}
