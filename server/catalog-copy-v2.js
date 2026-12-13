// Reviewed captions for the published artwork. Only fill blank fields on the matching asset.
const captions = {
 "iro067fnnoadi3qqpivt.webp":["Bodyplex Deodorant Mist dạng xịt giúp kiểm soát mùi và mồ hôi.","Bodyplex Deodorant Mist helps control odor and perspiration.","Bodyplexのデオドラントミストはニオイや汗を抑えます。"],
 "awq8stbvx8fe187ik3td.webp":["12 chiết xuất thực vật, gồm cúc La Mã, hoa oải hương và cúc kim tiền.","12 botanical extracts including chamomile, lavender and calendula.","カモミール、ラベンダー、カレンデュラなど12種類の植物エキス。"],
 "scagwglubbtbbdckn7pa.webp":["Công thức không chứa cồn, dành cho da nhạy cảm.","Alcohol-free formula for sensitive skin.","敏感肌向けのアルコールフリー処方。"],
 "tjusiuyohpwt3mqtdpcx.webp":["Hương hoa hồng và phong lữ. Dùng một lần xịt cho vùng da cần chăm sóc.","Rose and geranium scent. Apply one spray to the target area.","ローズとゼラニウムの香り。気になる部分にひと吹きします。"],
 "p4fmwmkdyh9azvt0ll4c.webp":["White Gel chăm sóc vùng da sẫm màu ở nách, vùng bikini và đầu nhũ hoa.","White Gel for uneven tone on the underarms, bikini line and nipples.","脇、ビキニライン、乳首の色むらをケアするホワイトジェル。"],
 "adxhrzbnhdnpbvyrko80.webp":["Gel dưỡng ẩm với chiết xuất cam thảo.","Moisturizing gel with licorice extract.","甘草エキス配合の保湿ジェル。"],
 "sz3jlk7abkhsntvvlbzu.webp":["Bảy chiết xuất thực vật gồm lô hội, cam thảo và quả mận.","Seven botanical extracts including aloe, licorice and plum.","アロエ、甘草、プラムなど7種類の植物エキス。"],
 "pslocskfe1mb6chqlh51.webp":["Chiết xuất táo đỏ, cam thảo và atisô. Hương hoa hồng và phong lữ.","Jujube, licorice and artichoke extracts with a rose and geranium scent.","ナツメ、甘草、アーティチョークのエキス。ローズとゼラニウムの香り。"],
 "wwfhlo9zk3xyy5ap9iqo.webp":["Bodyplex Whip Care là bọt vệ sinh vùng nhạy cảm.","Bodyplex Whip Care is a foaming intimate wash.","Bodyplex Whip Careはデリケートゾーン用の泡ソープです。"],
 "add7dlamu13fvx8tfgdz.png":["Công thức có dịch lên men sữa đậu nành và Lactobacillus.","With fermented soy milk and Lactobacillus.","豆乳発酵液と乳酸菌を配合。"],
 "ja0muvdtpryrk2anfkhi.webp":["Thành phần gồm rễ cam thảo, tanin quả hồng và trà xanh.","Ingredients include licorice root, persimmon tannins and green tea.","甘草根、柿タンニン、緑茶を配合。"],
 "u403qxyw6gdsd1veba08.webp":["Bọt mịn, đàn hồi giúp làm sạch nhẹ nhàng.","Fine, springy foam for gentle cleansing.","きめ細かく弾力のある泡でやさしく洗えます。"],
 "nfuwdw0rr234efnktjix.webp":["Giới thiệu bác sĩ Miyamoto Akiko và việc chăm sóc vùng nhạy cảm.","Dr. Miyamoto Akiko on intimate care.","宮本先生によるデリケートゾーンケアの紹介。"],
 "z2drpmdpinix5jesuucf.webp":["Bộ đôi Whip Care làm sạch và Deodorant Mist kiểm soát mùi.","Whip Care cleanser and Deodorant Mist for odor control.","洗浄用のWhip Careとニオイ対策のデオドラントミスト。"],
 "dwmubcvxbrbrqgol6yic.webp":["Sáng và tối làm sạch với Whip Care. Dùng Deodorant Mist trong ngày khi cần.","Cleanse with Whip Care morning and evening. Use Deodorant Mist during the day as needed.","朝晩はWhip Careで洗い、日中は必要に応じてデオドラントミストを使います。"],
};

export function catalogCopyPatch(id,data) {
 const patch={},sheet={...data.translationSheet};
 function fill(item,field,path,[vi,en,ja]) {
   const key=JSON.stringify([id,...path,field]);
   item[field]=vi;
   sheet[key]={vi,en,ja};
 }
 if(id==='third-story' && data.slug==='whip-care-bodyplex') {
   if(!data.description?.trim())fill(patch,'description',[],captions['wwfhlo9zk3xyy5ap9iqo.webp']);
   if(data.shoppingGuide?.includes('ngứa ngày')){
     patch.shoppingGuide=data.shoppingGuide.replace('ngứa ngày','ngứa ngáy');
     const key=JSON.stringify([id,'shoppingGuide']);
     if(sheet[key]?.vi===data.shoppingGuide)sheet[key]={...sheet[key],vi:patch.shoppingGuide};
   }
 }
 let changed=false;
 const sections=(Array.isArray(data.detailSections)?data.detailSections:[]).map(block=>{
   if(!block?.id)return block;
   const path=['detailSections','@'+block.id], next={...block};
   const caption=captions[block.image?.split('/').pop()];
   if(caption&&!block.imageAlt?.trim()){
     fill(next,'imageAlt',path,caption);
     changed=true;
   }
   if(id==='combo-3'&&data.slug==='combo-tu-tin-quyen-ru'&&block.content?.trim()==='tốt quá'){
     fill(next,'content',path,['Bộ đôi gồm Deodorant Mist dạng xịt giúp kiểm soát mùi và White Gel dưỡng ẩm cho vùng da sẫm màu.','The duo includes Deodorant Mist for odor control and White Gel to moisturize areas of uneven tone.','ニオイを抑えるデオドラントミストと、色むらが気になる部分を保湿するホワイトジェルのセットです。']);
     changed=true;
   }
   return next;
 });
 if(changed)patch.detailSections=sections;
 return Object.keys(patch).length?{...patch,translationSheet:sheet}:null;
}

export function hasVietnameseArtwork(image) {
  return typeof image === "string" && Object.hasOwn(captions, image.split("/").pop());
}
