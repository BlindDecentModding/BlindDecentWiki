'use strict';
/* Original Wiki interface. Coordinates and map registration are supplied separately. */
window.WikiAtlas=(()=>{
 let active=null;
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const palette=['#49d1dd','#e6b45f','#cf84e8','#8ccf9d','#f28e74','#92a6e8'];
 const symbols={landmark:'<path d="m12 3 8 17H4L12 3Zm0 6v5m0 3v1"/>',respawn:'<path d="M5 8a8 8 0 1 1-1 8M5 3v6h6m1 1v7m-3-4h6"/>',teleport:'<path d="m13 2-8 12h6l-1 8 9-13h-6l1-7Z"/>',entrance:'<path d="M5 21V8l7-5 7 5v13M9 21v-9h6v9M3 21h18"/>',quest:'<path d="m12 3 9 9-9 9-9-9 9-9Zm0 4v7m0 3v1"/>',default:'<path d="m12 3 9 9-9 9-9-9 9-9Z"/><circle cx="12" cy="12" r="2.5"/>'};
 const glyph=kind=>`<svg viewBox="0 0 24 24" aria-hidden="true">${symbols[kind]||symbols.default}</svg>`;
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 function destroy(){active?.destroy();active=null}
 function mount(host,data={},selectedId=''){
  destroy();
  const input=Array.isArray(data.markers)?data.markers:[];
  const markers=input.filter(m=>m.id&&m.name&&Number.isFinite(m.x)&&Number.isFinite(m.y));
  const supplied=Array.isArray(data.categories)?data.categories:[];
  const usedKinds=[...new Set(markers.map(m=>m.kind||'landmark'))],kinds=[...supplied.map(c=>c.id).filter(id=>usedKinds.includes(id)),...usedKinds.filter(id=>!supplied.some(c=>c.id===id))];
  const categories=kinds.map((id,i)=>{const source=supplied.find(c=>c.id===id)||{};return {id,label:source.label||id.replace(/[_-]/g,' ').replace(/^./,s=>s.toUpperCase()),color:/^#[\da-f]{3,8}$/i.test(source.color||'')?source.color:palette[i%palette.length],icon:source.icon||id,defaultVisible:source.defaultVisible!==false}});
  const categoryMap=new Map(categories.map(c=>[c.id,c]));
  const markerMap=new Map(markers.map(m=>[String(m.id),m]));
  const matrix=Array.isArray(data.projection)&&data.projection.length===6?data.projection:[1,0,0,1,0,0];
  const project=(x,y)=>({x:matrix[0]*x+matrix[2]*y+matrix[4],y:matrix[1]*x+matrix[3]*y+matrix[5]});
  const rawBounds=Array.isArray(data.bounds)&&data.bounds.length===4?data.bounds:markers.length?[Math.min(...markers.map(m=>m.x)),Math.min(...markers.map(m=>m.y)),Math.max(...markers.map(m=>m.x)),Math.max(...markers.map(m=>m.y))]:[0,0,1000,1000];
  const corners=[[rawBounds[0],rawBounds[1]],[rawBounds[2],rawBounds[1]],[rawBounds[0],rawBounds[3]],[rawBounds[2],rawBounds[3]]].map(([x,y])=>project(x,y));
  const bounds=[Math.min(...corners.map(p=>p.x)),Math.min(...corners.map(p=>p.y)),Math.max(...corners.map(p=>p.x)),Math.max(...corners.map(p=>p.y))];
  if(bounds[0]===bounds[2]){bounds[0]-=500;bounds[2]+=500}if(bounds[1]===bounds[3]){bounds[1]-=500;bounds[3]+=500}
  const regions=[...new Set(markers.map(m=>m.region).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  const title=data.title||'The Cavern';
  host.innerHTML=`<div class="breadcrumb"><a href="#home">BLIND DESCENT</a><b>/</b><span>ATLAS</span></div><div class="atlas-heading"><div><span class="eyebrow">INTERACTIVE ATLAS</span><h1>${escape(title)}</h1></div><a class="small-tag" href="#article/World/Index">Locations guide</a></div><p class="atlas-intro">Explore landmarks, respawn points and travel locations.</p><section class="atlas" aria-label="Interactive ${escape(title)} map"><div class="atlas-toolbar"><label class="atlas-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg><input type="search" autocomplete="off" aria-label="Search map locations" placeholder="Search locations…"></label>${regions.length?`<label class="atlas-region-label"><span class="atlas-sr-only">Filter map by region</span><select class="atlas-region"><option value="">All areas</option>${regions.map(r=>`<option value="${escape(r)}">${escape(r)}</option>`).join('')}</select></label>`:''}<button type="button" class="atlas-clear">Clear filters</button></div><fieldset class="atlas-layers"><legend class="atlas-sr-only">Show map categories</legend>${categories.map(c=>`<label style="--marker-color:${c.color}"><input type="checkbox" value="${escape(c.id)}"${c.defaultVisible?' checked':''}><span class="atlas-layer-icon">${glyph(c.icon)}</span><span>${escape(c.label)}</span><small>${markers.filter(m=>(m.kind||'landmark')===c.id).length}</small></label>`).join('')}</fieldset><div class="atlas-layout"><div class="atlas-map-column"><div class="atlas-stage" tabindex="0" role="region" aria-label="${escape(title)} map. Drag to pan. Scroll or use plus and minus to zoom. Arrow keys move the map; Home fits all locations." aria-describedby="atlas-map-help"><div class="atlas-map-underlay" aria-hidden="true"></div><svg class="atlas-grid" aria-hidden="true"></svg><div class="atlas-marker-layer"></div><div class="atlas-map-label" aria-hidden="true"><span>LOCATION MAP</span><strong>${escape(title)}</strong></div><div class="atlas-controls" aria-label="Map controls"><button type="button" data-map-action="in" aria-label="Zoom in">+</button><button type="button" data-map-action="out" aria-label="Zoom out">−</button><button type="button" data-map-action="fit" aria-label="Fit all locations" title="Fit all locations"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5M9 9l-5-5m11 5 5-5M9 15l-5 5m11-5 5 5"/></svg></button></div><div class="atlas-map-readout" aria-hidden="true"><span class="atlas-zoom">100%</span><span>${escape(data.orientationLabel||'TOP-DOWN VIEW')}</span></div><div class="atlas-no-points" hidden>No locations match.<button type="button" data-map-action="clear">Clear filters</button></div></div><div class="atlas-map-footer" id="atlas-map-help"><span>Drag to pan <b>·</b> Scroll to zoom <b>·</b> Select a marker</span><span class="atlas-visible-count"></span></div></div><aside class="atlas-places" aria-label="Map locations"><div class="atlas-detail" aria-live="polite"></div><div class="atlas-list-heading"><h2>LOCATIONS</h2><span class="atlas-list-count"></span></div><div class="atlas-location-list" role="list"></div></aside></div></section><p class="atlas-coverage">${escape(data.coverage?.note||'Locations show known landmarks and travel points. Routes between them are not charted.')}</p><div class="atlas-announcement atlas-sr-only" role="status"></div>`;
  const query=s=>host.querySelector(s),stage=query('.atlas-stage'),layer=query('.atlas-marker-layer'),underlay=query('.atlas-map-underlay'),grid=query('.atlas-grid'),list=query('.atlas-location-list'),detail=query('.atlas-detail'),search=query('.atlas-search input'),region=query('.atlas-region');
  const controller=new AbortController(),signal=controller.signal;
  const on=(target,event,fn,options={})=>target.addEventListener(event,fn,{...options,signal});
  const initialSelected=markerMap.has(String(selectedId))?String(selectedId):'';
  let selected='',visible=[],width=1,height=1,fitScale=1,zoom=1,cx=(bounds[0]+bounds[2])/2,cy=(bounds[1]+bounds[3])/2,frame=0,destroyed=false,dragged=false;
  const nodes=new Map(),points=new Map(markers.map(m=>[String(m.id),project(m.x,m.y)])),enabled=new Set(categories.filter(c=>c.defaultVisible).map(c=>c.id));
  const screen=p=>({x:width/2+(p.x-cx)*fitScale*zoom,y:height/2+(p.y-cy)*fitScale*zoom});
  markers.forEach(m=>{const id=String(m.id),category=categoryMap.get(m.kind||'landmark'),button=document.createElement('button');button.type='button';button.className='atlas-marker';button.dataset.markerId=id;button.style.setProperty('--marker-color',category.color);button.setAttribute('aria-label',`${m.name} · ${category.label}${m.region?' · '+m.region:''}`);button.setAttribute('aria-pressed','false');button.innerHTML=glyph(category.icon)+`<span class="atlas-marker-tooltip">${escape(m.name)}</span>`;layer.append(button);nodes.set(id,button)});
  let background=null;
  if(data.background?.src){background=document.createElement('img');background.src=data.background.src;background.alt='';background.draggable=false;background.className='atlas-map-image';background.style.opacity=String(clamp(Number(data.background.opacity??1),0,1));underlay.append(background)}
  const announce=message=>{query('.atlas-announcement').textContent=message};
  function schedule(){if(!frame&&!destroyed)frame=requestAnimationFrame(draw)}
  function draw(){frame=0;if(destroyed)return;
   const s=fitScale*zoom;
   nodes.forEach((node,id)=>{const p=screen(points.get(id));node.style.left=p.x+'px';node.style.top=p.y+'px';node.classList.toggle('is-selected',id===selected);node.setAttribute('aria-pressed',String(id===selected));node.classList.toggle('is-offscreen',p.x<-25||p.y<-25||p.x>width+25||p.y>height+25)});
   if(background){const b=data.background.bounds||rawBounds,p=screen(project(b[0],b[1])),px=screen(project(b[2],b[1])),py=screen(project(b[0],b[3]));background.style.left='0px';background.style.top='0px';background.style.width='1000px';background.style.height='1000px';background.style.transform=`matrix(${(px.x-p.x)/1000},${(px.y-p.y)/1000},${(py.x-p.x)/1000},${(py.y-p.y)/1000},${p.x},${p.y})`;background.style.transformOrigin='0 0'}
   const rough=90/s,power=Math.pow(10,Math.floor(Math.log10(rough))),factor=rough/power,step=(factor<2?2:factor<5?5:10)*power;
   const minX=cx-width/(2*s),maxX=cx+width/(2*s),minY=cy-height/(2*s),maxY=cy+height/(2*s),lines=[];
   for(let x=Math.floor(minX/step)*step;x<=maxX;x+=step){const pos=screen({x,y:cy}).x;lines.push(`<path d="M${pos.toFixed(2)} 0V${height}"/>`)}
   for(let y=Math.floor(minY/step)*step;y<=maxY;y+=step){const pos=screen({x:cx,y}).y;lines.push(`<path d="M0 ${pos.toFixed(2)}H${width}"/>`)}
   grid.setAttribute('viewBox',`0 0 ${width} ${height}`);grid.innerHTML=lines.join('');query('.atlas-zoom').textContent=Math.round(zoom*100)+'%';
  }
  function fit(announceFit=true){cx=(bounds[0]+bounds[2])/2;cy=(bounds[1]+bounds[3])/2;zoom=1;schedule();if(announceFit)announce('Map fitted to all locations.')}
  function measure(){const rect=stage.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height);fitScale=Math.min(Math.max(1,width-110)/(bounds[2]-bounds[0]),Math.max(1,height-110)/(bounds[3]-bounds[1]));schedule()}
  function changeZoom(next,px=width/2,py=height/2){const old=fitScale*zoom;next=clamp(next,0.65,16);cx+=(px-width/2)/old-(px-width/2)/(fitScale*next);cy+=(py-height/2)/old-(py-height/2)/(fitScale*next);zoom=next;schedule()}
  function drawDetail(){const marker=markerMap.get(selected);if(!marker){detail.innerHTML='<span class="eyebrow">PLAN YOUR EXPEDITION</span><h2>A world beneath the surface</h2><p>Select a point on the map or choose a location below.</p>';return}
   const category=categoryMap.get(marker.kind||'landmark');
   detail.innerHTML=`<div class="atlas-selected-kind" style="--marker-color:${category.color}">${glyph(category.icon)}<span>${escape(category.label)}</span><button type="button" class="atlas-dismiss" aria-label="Close selected location">×</button></div><h2>${escape(marker.name)}</h2>${marker.region?`<p class="atlas-selected-region">${escape(marker.region)}</p>`:''}${marker.subtitle?`<p>${escape(marker.subtitle)}</p>`:''}${marker.description?`<p>${escape(marker.description)}</p>`:''}<div class="atlas-detail-actions"><button type="button" class="atlas-center">Center map</button><button type="button" class="atlas-share">Copy link</button></div>${marker.guideHref&&/^#(?:article|item)\//.test(marker.guideHref)?`<a class="atlas-guide-link" href="${escape(marker.guideHref)}">Read location guide</a>`:''}`;
  }
  function select(id,{center=true,updateHash=true}={}){id=String(id);if(!markerMap.has(id))return;
   const marker=markerMap.get(id);let changed=false;if(!enabled.has(marker.kind||'landmark')){enabled.add(marker.kind||'landmark');host.querySelectorAll('.atlas-layers input').forEach(c=>{c.checked=enabled.has(c.value)});changed=true}
   const q=search.value.toLocaleLowerCase().trim();if(q&&![marker.name,marker.region,categoryMap.get(marker.kind||'landmark').label].filter(Boolean).join(' ').toLocaleLowerCase().includes(q)){search.value='';changed=true}if(region?.value&&region.value!==marker.region){region.value='';changed=true}if(changed)filter();selected=id;
   if(center){const p=points.get(id);cx=p.x;cy=p.y;zoom=Math.max(zoom,1.7)}
   if(updateHash)history.replaceState(null,'','#atlas/'+encodeURIComponent(id));drawDetail();renderList();schedule();announce(marker.name+' selected.');
  }
  function renderList(){list.innerHTML=visible.length?visible.map(m=>{const id=String(m.id),c=categoryMap.get(m.kind||'landmark');return `<div role="listitem"><button type="button" class="atlas-location${id===selected?' is-selected':''}" data-location-id="${escape(id)}" aria-pressed="${id===selected}" style="--marker-color:${c.color}"><span class="atlas-list-symbol">${glyph(c.icon)}</span><span><strong>${escape(m.name)}</strong><small>${escape(m.region||c.label)}</small></span></button></div>`}).join(''):'<p class="atlas-list-empty">No locations match your filters.</p>';query('.atlas-list-count').textContent=String(visible.length)}
  function filter(){const q=search.value.toLocaleLowerCase().trim(),r=region?.value||'';visible=markers.filter(m=>enabled.has(m.kind||'landmark')&&(!r||m.region===r)&&(!q||[m.name,m.region,categoryMap.get(m.kind||'landmark').label].filter(Boolean).join(' ').toLocaleLowerCase().includes(q))).sort((a,b)=>a.name.localeCompare(b.name)||String(a.id).localeCompare(String(b.id)));
   const ids=new Set(visible.map(m=>String(m.id)));nodes.forEach((node,id)=>node.hidden=!ids.has(id));if(selected&&!ids.has(selected)){selected='';history.replaceState(null,'','#atlas');drawDetail()}query('.atlas-no-points').hidden=visible.length>0;query('.atlas-visible-count').textContent=`${visible.length} / ${markers.length} points`;renderList();announce(visible.length+' locations shown.');schedule()
  }
  function clear(){search.value='';if(region)region.value='';categories.forEach(c=>enabled.add(c.id));host.querySelectorAll('.atlas-layers input').forEach(c=>c.checked=true);filter()}
  on(search,'input',filter);if(region)on(region,'change',filter);
  on(query('.atlas-layers'),'change',e=>{if(e.target.matches('input')){e.target.checked?enabled.add(e.target.value):enabled.delete(e.target.value);filter()}});
  on(query('.atlas-clear'),'click',clear);
  on(host,'click',async e=>{const action=e.target.closest('[data-map-action]')?.dataset.mapAction;if(action==='in'){changeZoom(zoom*1.4);announce('Zoom '+Math.round(zoom*100)+' percent.')}else if(action==='out'){changeZoom(zoom/1.4);announce('Zoom '+Math.round(zoom*100)+' percent.')}else if(action==='fit')fit();else if(action==='clear')clear();
   const id=e.target.closest('[data-marker-id]')?.dataset.markerId||e.target.closest('[data-location-id]')?.dataset.locationId;if(id&&!dragged)select(id);
   if(e.target.closest('.atlas-dismiss')){selected='';history.replaceState(null,'','#atlas');drawDetail();renderList();schedule()}
   if(e.target.closest('.atlas-center')&&selected){const p=points.get(selected);cx=p.x;cy=p.y;schedule();stage.focus({preventScroll:true});announce('Map centered on '+markerMap.get(selected).name+'.')}
   if(e.target.closest('.atlas-share')&&selected){const button=e.target.closest('.atlas-share'),url=new URL(location.href);url.hash='atlas/'+encodeURIComponent(selected);try{await navigator.clipboard.writeText(url.href);if(!destroyed&&button.isConnected){button.textContent='Link copied';announce('Location link copied.')}}catch{if(!destroyed){button.textContent='Select link below';let output=detail.querySelector('.atlas-share-fallback');if(!output){output=document.createElement('input');output.className='atlas-share-fallback';output.readOnly=true;output.setAttribute('aria-label','Location share link');detail.append(output)}output.value=url.href;output.focus();output.select()}}}
  });
  on(stage,'wheel',e=>{e.preventDefault();const rect=stage.getBoundingClientRect();changeZoom(zoom*Math.exp(-clamp(e.deltaY,-300,300)*0.002),e.clientX-rect.left,e.clientY-rect.top)},{passive:false});
  const pointers=new Map();let gesture=null;
  const gestureState=()=>{const p=[...pointers.values()];return p.length>1?{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}:p[0]?{...p[0],d:0}:null};
  on(stage,'pointerdown',e=>{if(e.button!==0||e.target.closest('button,a,input,select'))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});stage.setPointerCapture(e.pointerId);stage.classList.add('is-dragging');stage.focus({preventScroll:true});gesture=gestureState();dragged=false});
  on(stage,'pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const next=gestureState();if(gesture&&next){const dx=next.x-gesture.x,dy=next.y-gesture.y;if(Math.abs(dx)+Math.abs(dy)>2)dragged=true;cx-=dx/(fitScale*zoom);cy-=dy/(fitScale*zoom);if(gesture.d>0&&next.d>0){const rect=stage.getBoundingClientRect();changeZoom(zoom*next.d/gesture.d,next.x-rect.left,next.y-rect.top)}schedule()}gesture=next});
  function endPointer(e){pointers.delete(e.pointerId);gesture=gestureState();if(!pointers.size){stage.classList.remove('is-dragging');setTimeout(()=>dragged=false,0)}}
  on(stage,'pointerup',endPointer);on(stage,'pointercancel',endPointer);on(stage,'lostpointercapture',endPointer);
  on(stage,'keydown',e=>{if(e.target!==stage)return;const amount=(e.shiftKey?140:65)/(fitScale*zoom);let handled=true;if(e.key==='ArrowLeft')cx-=amount;else if(e.key==='ArrowRight')cx+=amount;else if(e.key==='ArrowUp')cy-=amount;else if(e.key==='ArrowDown')cy+=amount;else if(e.key==='+'||e.key==='=')changeZoom(zoom*1.4);else if(e.key==='-'||e.key==='_')changeZoom(zoom/1.4);else if(e.key==='Home'||e.key==='0')fit();else handled=false;if(handled){e.preventDefault();schedule()}});
  const observer=new ResizeObserver(measure);observer.observe(stage);measure();filter();drawDetail();
  if(initialSelected)select(initialSelected,{updateHash:false});
  active={destroy(){destroyed=true;controller.abort();observer.disconnect();if(frame)cancelAnimationFrame(frame);pointers.clear()},select(id){if(markerMap.has(String(id)))select(String(id))},getState(){return {selected,visible:visible.map(m=>m.id),zoom,cx,cy}}};
  return active;
 }
 return {mount,destroy};
})();
