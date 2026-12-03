'use strict';
/* Standalone harvesting field guide. Game configuration is supplied separately. */
window.WikiHarvest=(()=>{
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const array=value=>Array.isArray(value)?value:[];
 const unique=values=>[...new Set(values)];
 const categories={plants:'Plants',trees:'Trees',fungi:'Fungi',minerals:'Minerals',other:'Other resources'};
 const methods={pickup:'Pick up',tree:'Tree harvesting',breakable:'Break apart',custom:'Special interaction'};
 const productKinds={pickup:'Pickup',resources:'Resources',fruits:'Fruit',leaves:'Leaves',loot:'Drops'};
 const href=id=>'#harvest/'+encodeURIComponent(id);
 const itemHref=id=>'#item/'+encodeURIComponent(id);
 let active=null;

 function valueText(value){
  if(value===undefined)return 'Not recorded';
  if(value===null)return 'Not set';
  if(typeof value==='boolean')return value?'Yes':'No';
  if(typeof value==='number')return String(value);
  if(typeof value==='string')return value===''?'Empty text':value;
  if(Array.isArray(value))return value.length?value.map(valueText).join(', '):'Empty list';
  return JSON.stringify(value);
 }
 function quantityText(quantity){
  if(!quantity||typeof quantity!=='object')return 'Quantity not recorded';
  if(quantity.amount!==null&&quantity.amount!==undefined)return valueText(quantity.amount);
  const hasMin=quantity.min!==null&&quantity.min!==undefined,hasMax=quantity.max!==null&&quantity.max!==undefined;
  if(hasMin&&hasMax)return quantity.min===quantity.max?valueText(quantity.min):valueText(quantity.min)+'–'+valueText(quantity.max);
  if(hasMin)return 'Minimum '+valueText(quantity.min);
  if(hasMax)return 'Maximum '+valueText(quantity.max);
  return 'Quantity not recorded';
 }
 function durationText(seconds){
  if(typeof seconds!=='number'||!Number.isFinite(seconds)||seconds<=0)return valueText(seconds)+' seconds';
  let remainder=seconds;
  const parts=[];
  [[86400,'day'],[3600,'hr'],[60,'min']].forEach(([size,label])=>{
   const amount=Math.floor(remainder/size);
   if(amount){parts.push(amount+' '+label+(label==='day'&&amount!==1?'s':''));remainder-=amount*size}
  });
  if(remainder)parts.push(Number(remainder.toPrecision(12))+' sec');
  return parts.join(' ');
 }
 function respawnText(respawn,exact=false){
  if(!respawn||respawn.present!==true)return 'Not recorded';
  const value=valueText(respawn.value);
  if(respawn.unit==='seconds'){
   const duration=durationText(respawn.value);
   return exact&&duration!==value+' seconds'?duration+' ('+value+' seconds)':duration;
  }
  return respawn.unit?value+' '+respawn.unit:value;
 }
 function unknownRespawnUnit(entries){return entries.some(entry=>entry.respawn?.present===true&&!entry.respawn?.unit)}
 function respawnHeading(entries){return `Configured respawn${unknownRespawnUnit(entries)?'<small>Unit unconfirmed</small>':''}`}
 function respawnNote(entries){return unknownRespawnUnit(entries)?'Respawn values are configured game values. Their time unit and the conditions for resources to return are unconfirmed.':'Respawn timers are configured values. Actual resource returns can depend on the respawn path and player-specific settings.'}
 function normalized(data={}){
  const entries=array(data.entries).filter(entry=>entry&&entry.id&&entry.name),entryMap=new Map(entries.map(entry=>[String(entry.id),entry]));
  const supplied=array(data.groups),used=new Set(),groups=[];
  supplied.forEach(group=>{
   const variants=array(group.entryIds).map(id=>entryMap.get(String(id))).filter(Boolean);
   if(!group.id||!group.name||!variants.length)return;
   variants.forEach(entry=>used.add(entry.id));
   groups.push({...group,category:group.category||variants[0].category||'other',variants});
  });
  entries.filter(entry=>!used.has(entry.id)).forEach(entry=>groups.push({id:entry.groupId||entry.id,name:entry.name,category:entry.category||'other',variants:[entry]}));
  // Name groups keep configured variants together even when supplied as separate records.
  const nameMap=new Map();
  groups.forEach(group=>{
   const key=String(group.name).trim().toLocaleLowerCase();
   if(!nameMap.has(key))nameMap.set(key,{...group,aliases:[String(group.id)],variants:[]});
   const merged=nameMap.get(key);
   merged.aliases=unique([...merged.aliases,String(group.id)]);
   group.variants.forEach(entry=>{if(!merged.variants.some(existing=>existing.id===entry.id))merged.variants.push(entry)});
  });
  const result=[...nameMap.values()].sort((a,b)=>a.name.localeCompare(b.name));
  result.forEach(group=>{
   const products=group.variants.flatMap(entry=>array(entry.products));
   group.products=products.filter((product,index)=>product.itemId&&products.findIndex(other=>other.itemId===product.itemId&&other.recipe===product.recipe)===index);
   group.categories=unique(group.variants.map(entry=>entry.category||group.category));
  });
  return {entries,groups:result};
 }
 function productLink(product,showQuantity=false){
  const name=product.name||'Unidentified product',icon=window.WIKI_DATA?.icons?.items?.[product.itemId],known=array(window.WIKI_DATA?.items).some(item=>item.id===product.itemId);
  const image=icon?.src?`<img class="game-icon" src="${esc(icon.src)}" alt="" loading="lazy" decoding="async" width="40" height="40">`:'';
  const link=known?`<a class="harvest-product-link" href="${esc(itemHref(product.itemId))}">${image}<span>${esc(name)}</span></a>`:`<span>${esc(name)}</span>`;
  return `<span class="harvest-product">${link}${product.recipe===true?'<span class="harvest-recipe-label">Recipe unlock</span>':''}${showQuantity?`<span class="harvest-quantity">${esc(quantityText(product.quantity))}</span>`:''}</span>`;
 }
 function productsMarkup(products,showQuantity=false){
  return products.length?`<div class="harvest-products">${products.map(product=>productLink(product,showQuantity)).join('')}</div>`:'<span class="harvest-muted">Yield not established</span>';
 }
 function groupRespawn(group){
  const values=unique(group.variants.map(entry=>respawnText(entry.respawn)));
  return values.join(' / ');
 }
 function groupMethods(group){return unique(group.variants.map(entry=>methods[entry.harvestMethod]||'Harvest')).join(' / ')}
 function groupSearchText(group){return [group.name,...group.products.map(product=>product.name||'')].join(' ').toLocaleLowerCase()}
 function scopeMatches(group,scope){return scope==='all'||scope==='flora'&&group.categories.some(kind=>['plants','trees','fungi'].includes(kind))||group.categories.includes(scope)}
 function listMarkup(groups){
  return `<div class="table-wrap harvest-table-wrap"><table class="harvest-table"><thead><tr><th scope="col">Source</th><th scope="col">Harvesting method</th><th scope="col">Products</th><th scope="col">${respawnHeading(groups.flatMap(group=>group.variants))}</th></tr></thead><tbody>${groups.map(group=>`<tr><th scope="row"><a href="${esc(href(group.id))}">${esc(group.name)}</a><small>${esc(unique(group.categories.map(kind=>categories[kind]||'Other resources')).join(' / '))}${group.variants.length>1?' · '+group.variants.length+' variants':''}</small></th><td>${esc(groupMethods(group))}</td><td>${productsMarkup(group.products)}</td><td class="harvest-respawn">${esc(groupRespawn(group))}</td></tr>`).join('')}</tbody></table></div>`;
 }
 function overviewMarkup(data){
  const {groups,entries}=normalized(data),floraCount=groups.filter(group=>scopeMatches(group,'flora')).length;
  return `<div class="breadcrumb"><a href="#home">BLIND DESCENT</a><b>/</b><span>FIELD GUIDE</span></div><div class="page-heading"><div><span class="eyebrow">FLORA & RESOURCES</span><h1>Plants & harvesting</h1></div><a class="small-tag" href="#database">All items</a></div><p class="lead">Find plants, trees and fungi, their harvestable products, and the settings that control harvesting.</p><p class="harvest-unit-note">${esc(respawnNote(entries))}</p><section class="harvest-browser" aria-label="Harvestable resources"><div class="filters harvest-filters"><label class="harvest-filter-label"><span>Search sources or products</span><input class="filter-input harvest-search" type="search" autocomplete="off" placeholder="Search plants or harvested items…"></label><label class="harvest-filter-label"><span>Resource type</span><select class="filter-select harvest-category"><option value="flora">All flora (${floraCount})</option>${Object.entries(categories).map(([id,label])=>`<option value="${esc(id)}">${esc(label)} (${groups.filter(group=>scopeMatches(group,id)).length})</option>`).join('')}<option value="all">All resources (${groups.length})</option></select></label><label class="harvest-filter-label"><span>Harvesting method</span><select class="filter-select harvest-method"><option value="">All methods</option>${Object.entries(methods).map(([id,label])=>`<option value="${esc(id)}">${esc(label)}</option>`).join('')}</select></label><button class="line-button harvest-reset" type="button">Reset filters</button></div><p class="result-count harvest-count" role="status" aria-live="polite"></p><div class="harvest-results"></div></section>`;
 }
 function factsMarkup(facts){
  return `<dl class="harvest-facts">${facts.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
 }
 function technicalMarkup(entry){
  const technical=entry.technical||{},facts=[['Entry ID',entry.id]];
  if(technical.definition)facts.push(['Definition',technical.definition]);
  if(technical.customActor)facts.push(['Custom actor',technical.customActor]);
  array(entry.tools).forEach(tool=>{if(tool.tag)facts.push(['Tool tag',tool.tag])});
  array(entry.products).forEach(product=>{if(product.itemId)facts.push(['Product tag',product.itemId])});
  return `<details class="disclosure harvest-identifiers"><summary>Game identifiers</summary><div>${factsMarkup(facts)}${Object.entries(technical).filter(([key,value])=>!['definition','customActor'].includes(key)&&value!==undefined).map(([key,value])=>`<h4>${esc(key==='fields'?'Definition fields':key==='harvestFields'?'Harvesting fields':key)}</h4><pre>${esc(JSON.stringify(value,null,2))}</pre>`).join('')}</div></details>`;
 }
 function productDetails(entry){
  const products=array(entry.products);
  if(!products.length)return `<p class="harvest-muted">${entry.harvestMethod==='custom'?'Custom harvesting; yield not yet established.':'Harvested yield is not established for this variant.'}</p>`;
  const buckets=new Map();
  products.forEach(product=>{const kind=product.kind||'loot';if(!buckets.has(kind))buckets.set(kind,[]);buckets.get(kind).push(product)});
  return [...buckets].map(([kind,rows])=>`<div class="harvest-product-section"><h4>${esc(productKinds[kind]||'Products')}</h4>${rows.map(product=>`<div class="harvest-product-detail">${productLink(product,true)}${entry.harvestMethod==='tree'?'<p>Amount per configured resource entry; not a total per tree.</p>':''}${product.condition?`<p>${esc(product.condition)}</p>`:''}${product.rarity?`<p>Rarity: ${esc(product.rarity)}</p>`:''}${product.settings&&Object.keys(product.settings).length?`<details class="harvest-drop-settings"><summary>Product settings</summary>${factsMarkup(Object.entries(product.settings).map(([key,value])=>[key,valueText(value)]))}</details>`:''}</div>`).join('')}</div>`).join('');
 }
 function variantMarkup(entry,index,count,selected){
  const facts=[['Harvesting method',methods[entry.harvestMethod]||'Harvest'],['Configured respawn',respawnText(entry.respawn,true)+(entry.respawn?.present===true&&!entry.respawn?.unit?' (unit unconfirmed)':'')]];
  if(entry.health!==null&&entry.health!==undefined)facts.push(['Health',valueText(entry.health)]);
  facts.push(['Tools',array(entry.tools).length?unique(entry.tools.map(tool=>tool.name||'Unnamed tool')).join(', '):'Not recorded']);
  if(entry.interaction!==null&&entry.interaction!==undefined)facts.push(['Interaction',valueText(entry.interaction)]);
  const settings=array(entry.settings).map(setting=>[setting.label||setting.key||'Setting',valueText(setting.value)+(setting.unit?' '+setting.unit:'')]);
  const uniquePerPlayer=array(entry.settings).some(setting=>setting.key==='bUniquePerPlayer'&&setting.value===true);
  return `<section class="harvest-variant${selected?' is-selected':''}" id="${esc(entry.id)}" aria-labelledby="harvest-variant-title-${index}"><div class="harvest-variant-heading"><h3 id="harvest-variant-title-${index}">${count>1?'Variant '+(index+1):'Harvesting details'}</h3>${uniquePerPlayer?'<span class="harvest-player-setting">Unique per player</span>':''}${count>1?`<a class="harvest-variant-link" href="${esc(href(entry.id))}" aria-label="Link to variant ${index+1}">Link to variant</a>`:''}</div>${factsMarkup(facts)}<h3 class="harvest-products-heading">Harvested products</h3>${productDetails(entry)}${settings.length?`<h3>Technical settings</h3>${factsMarkup(settings)}`:''}${technicalMarkup(entry)}</section>`;
 }
 function detailMarkup(data,selectedId){
  const {groups}=normalized(data),id=String(selectedId),group=groups.find(group=>group.id===id||group.aliases.includes(id)||group.variants.some(entry=>entry.id===id));
  if(!group)return `<div class="breadcrumb"><a href="#flora">PLANTS & HARVESTING</a></div><h1>Resource not found</h1><p>Browse the <a href="#flora">harvesting guide</a> to find a resource.</p>`;
  const selectedEntry=group.variants.find(entry=>entry.id===id),plural=group.variants.length>1;
  return `<div class="breadcrumb"><a href="#home">BLIND DESCENT</a><b>/</b><a href="#flora">PLANTS & HARVESTING</a></div><div class="page-heading"><div><span class="eyebrow">${esc(unique(group.categories.map(kind=>categories[kind]||'Other resources')).join(' / '))}</span><h1>${esc(group.name)}</h1></div><a class="small-tag" href="#flora">Harvesting guide</a></div><p class="lead">${plural?`${group.variants.length} configured variants. Yields and harvesting settings are shown separately below.`:'Harvested products and harvesting settings.'}</p><p class="harvest-unit-note">${esc(respawnNote(group.variants))}</p>${plural?`<nav class="harvest-variant-nav" aria-label="Resource variants">${group.variants.map((entry,index)=>`<a href="${esc(href(entry.id))}" data-variant-target="${esc(entry.id)}"${selectedEntry?.id===entry.id?' aria-current="true"':''}>Variant ${index+1}</a>`).join('')}</nav>`:''}<div class="harvest-detail">${group.variants.map((entry,index)=>variantMarkup(entry,index,group.variants.length,selectedEntry?.id===entry.id)).join('')}</div>`;
 }
 function destroy(){active?.abort();active=null}
 function mount(host,data={},selectedId=''){
  destroy();
  if(!host)return;
  const controller=new AbortController();active=controller;
  if(selectedId){
   host.innerHTML=detailMarkup(data,selectedId);
   host.querySelectorAll('[data-variant-target]').forEach(link=>link.addEventListener('click',event=>{
    if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    const target=host.querySelectorAll('.harvest-variant');
    const section=[...target].find(section=>section.id===link.dataset.variantTarget);
    target.forEach(variant=>variant.classList.toggle('is-selected',variant===section));
    host.querySelectorAll('[data-variant-target]').forEach(other=>{if(other===link)other.setAttribute('aria-current','true');else other.removeAttribute('aria-current')});
    section?.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
   },{signal:controller.signal}));
   if(normalized(data).entries.some(entry=>entry.id===selectedId)){
    const section=[...host.querySelectorAll('.harvest-variant')].find(section=>section.id===selectedId);
    section?.scrollIntoView({block:'start'});
   }
   return;
  }
  host.innerHTML=overviewMarkup(data);
  const {groups}=normalized(data),query=host.querySelector('.harvest-search'),category=host.querySelector('.harvest-category'),method=host.querySelector('.harvest-method'),results=host.querySelector('.harvest-results'),count=host.querySelector('.harvest-count');
  const update=()=>{
   const term=query.value.trim().toLocaleLowerCase();
   const filtered=groups.filter(group=>scopeMatches(group,category.value)&&(!method.value||group.variants.some(entry=>entry.harvestMethod===method.value))&&(!term||groupSearchText(group).includes(term)));
   count.textContent=`${filtered.length} ${filtered.length===1?'source':'sources'}`;
   results.innerHTML=filtered.length?listMarkup(filtered):'<p class="empty-state">No resources match these filters. Try a product name or choose another resource type.</p>';
  };
  query.addEventListener('input',update,{signal:controller.signal});
  category.addEventListener('change',update,{signal:controller.signal});
  method.addEventListener('change',update,{signal:controller.signal});
  host.querySelector('.harvest-reset').addEventListener('click',()=>{query.value='';category.value='flora';method.value='';update();query.focus()},{signal:controller.signal});
  update();
 }
 function itemSources(itemId,data={}){
  const {groups}=normalized(data),matches=groups.filter(group=>group.products.some(product=>product.itemId===itemId));
  if(!matches.length)return '';
  const hasTree=matches.some(group=>group.variants.some(entry=>entry.harvestMethod==='tree'&&array(entry.products).some(product=>product.itemId===itemId)));
  return `<section class="harvest-item-sources" aria-label="Harvesting sources"><div class="section-head"><h2>HARVESTING SOURCES</h2><a href="#flora">Harvesting guide</a></div><div class="table-wrap"><table class="harvest-source-table"><thead><tr><th scope="col">Source</th><th scope="col">Harvesting method</th><th scope="col">Configured yield</th><th scope="col">${respawnHeading(matches.flatMap(group=>group.variants))}</th></tr></thead><tbody>${matches.map(group=>{const variants=group.variants.filter(entry=>array(entry.products).some(product=>product.itemId===itemId));const yields=unique(variants.flatMap(entry=>array(entry.products).filter(product=>product.itemId===itemId).map(product=>(product.recipe===true?'Recipe unlock · ':'')+quantityText(product.quantity))));return `<tr><th scope="row"><a href="${esc(href(group.id))}">${esc(group.name)}</a></th><td>${esc(unique(variants.map(entry=>methods[entry.harvestMethod]||'Harvest')).join(' / '))}</td><td>${esc(yields.join(' / '))}</td><td>${esc(unique(variants.map(entry=>respawnText(entry.respawn))).join(' / '))}</td></tr>`}).join('')}</tbody></table></div><p class="harvest-unit-note">See each source for variant-specific yields, tools and settings. ${hasTree?'For trees, amounts are per configured resource entry and are not totals per tree. ':''}${esc(respawnNote(matches.flatMap(group=>group.variants)))}</p></section>`;
 }
 function search(query,data={}){
  const term=String(query??'').trim().toLocaleLowerCase();
  if(!term)return [];
  return normalized(data).groups.filter(group=>groupSearchText(group).includes(term)).map(group=>({title:group.name,type:'Harvesting · '+(categories[group.category]||'Resources'),href:href(group.id)}));
 }
 return {mount,destroy,itemSources,search,normalized,quantityText,respawnText,valueText,listMarkup,overviewMarkup,detailMarkup};
})();
