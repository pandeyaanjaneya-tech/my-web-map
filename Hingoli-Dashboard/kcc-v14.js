'use strict';
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(n,d=0)=>n==null?'Not reported':Number(n).toLocaleString('en-IN',{minimumFractionDigits:d,maximumFractionDigits:d});
const canonical=t=>({'Aundha':'Aundha (Nagnath)','Kalmnuri':'Kalamnuri'}[t]||t);
const key=(t,v)=>JSON.stringify([t,v]);
const palette=['#B2182B','#EF8A62','#FEE08B','#91CF60','#1A9850'];
const categoryLabels=['Very low','Low','Moderate','Good','Very good'];
const percentage=b=>b?.target_lakh>0?100*b.achievement_lakh/b.target_lakh:null;
const classify=p=>p==null?'missing':p<=25?'0':p<=50?'1':p<=75?'2':p<=90?'3':'4';
const markerColor=c=>c==='missing'?'#9CA3AF':palette[Number(c)];
const map=L.map('map').setView([19.72,77.15],9);
const tiles=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(map);
for(const [name,z] of [['k-outline',450],['k-name',460],['k-incident',470],['k-marker',490]]){map.createPane(name);map.getPane(name).style.zIndex=z;if(name!=='k-marker')map.getPane(name).style.pointerEvents='none';}
const markerLayer=L.layerGroup().addTo(map),incidentLayer=L.layerGroup().addTo(map),labelLayer=L.layerGroup().addTo(map);
let data=null,villages=null,talukas=null,distress=null,annual=null,bankMap=new Map(),visible=[],boundaryLayer=null,villageLayer=null,districtBounds=null;
const point=f=>[f.properties.label_lat,f.properties.label_lon];
const villageKey=f=>key(canonical(f.properties.SUB_DIST),f.properties.NAME);
const row=(a,b)=>'<div class="k-row"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>';
function categoryOf(a){return a.kcc?classify(percentage(bankMap.get(a.bank))):'missing';}
function tooltip(a){
 const b=bankMap.get(a.bank),c=categoryOf(a),p=percentage(b);
 let h='<div class="k-profile"><header><strong>'+esc(a.name)+'</strong><small>'+esc(a.branch)+' · '+esc(a.village)+' · '+esc(a.taluka)+'</small></header><section>';
 if(!a.kcc)return h+'<div class="k-subtitle">No KCC reporting record</div><p class="note">Not a zero achievement. Location is approximate.</p></section></div>';
 const portfolio=a.kcc.scope==='district_portfolio';
 h+=row(portfolio?'District portfolio achievement':'Branch KCC achievement','₹ '+fmt(a.kcc.achievement_lakh,2)+' lakh')+row(portfolio?'District portfolio accounts':'Branch accounts',fmt(a.kcc.accounts));
 h+='<div class="k-subtitle">Consolidated bank performance</div>'+row('Bank target','₹ '+fmt(b.target_lakh,2)+' lakh')+row('Bank achievement','₹ '+fmt(b.achievement_lakh,2)+' lakh')+row('Target achievement',p==null?'Not reported':p.toFixed(2)+'% · '+categoryLabels[Number(c)]);
 if(portfolio)h+='<p class="note">District-wide PDCC portfolio managed at Hingoli; not local branch-only disbursement.</p>';
 h+='<p class="note">Colour reflects bank-wide achievement, not a branch target. Approximate village location.</p></section></div>';return h;
}
function fetchJSON(url){return fetch(url,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error(url+' HTTP '+r.status);return r.json();});}
function setLayer(layer,on){if(!layer)return;if(on&&!map.hasLayer(layer))layer.addTo(map);if(!on&&map.hasLayer(layer))map.removeLayer(layer);}
function populateVillages(){
 const t=$('k-taluka').value,prev=$('k-village').value;
 const list=villages.features.filter(f=>!t||canonical(f.properties.SUB_DIST)===t).sort((a,b)=>a.properties.NAME.localeCompare(b.properties.NAME));
 $('k-village').replaceChildren(new Option('All villages',''),...list.map(f=>new Option(f.properties.NAME+(t?'':' · '+canonical(f.properties.SUB_DIST)),villageKey(f))));
 if(list.some(f=>villageKey(f)===prev))$('k-village').value=prev;
}
function selectedSpatial(f){const t=$('k-taluka').value,v=$('k-village').value;return (!t||canonical(f.properties.SUB_DIST)===t)&&(!v||villageKey(f)===v);}
function creditPerHead(p) {
  const kharif=p['Agri Kharif 2025-26'], rabi=p['Agri Rabi 2025-26'], population=p.Population_2026;
  if (!Array.isArray(p.pacs_records) || !p.pacs_records.length) return 'N/A — no PACS recorded';
  if (!Number.isFinite(population) || population<0) return 'N/A — population unavailable';
  if (population===0) return 'N/A — zero population';
  const validCredit=v=>Number.isFinite(v)&&v>=0;
  if (!validCredit(kharif)&&!validCredit(rabi)) return 'N/A — both seasons unavailable';
  if (!validCredit(kharif)) return 'N/A — Kharif unavailable';
  if (!validCredit(rabi)) return 'N/A — Rabi unavailable';
  return '₹ '+Math.round((kharif+rabi)*100000/population).toLocaleString('en-IN');
}
function projectedPopulation(p) {
  return Number.isFinite(p.Population_2026) ? (p.Population_2026===0?'0 (Uninhabited)':fmt(p.Population_2026)) : 'Not available — update pacs.geojson';
}
function drawPolygons(){
 if(villageLayer)map.removeLayer(villageLayer);if(boundaryLayer)map.removeLayer(boundaryLayer);
 villageLayer=L.geoJSON(villages,{style:f=>({color:'#9eabb9',weight:.65,fillColor:'#f2f5f8',fillOpacity:selectedSpatial(f)?.48:.10}),onEachFeature:(f,l)=>{
   if($('k-hover').checked){const p=f.properties;l.bindTooltip('<div class="k-profile"><header><strong>'+esc(p.NAME)+'</strong></header><section>'+row('Total Population (2011)',fmt(p.Population))+row('Projected Population (2026)',projectedPopulation(p))+row('Credit per Head (2025–26)',creditPerHead(p))+'<p class="note">Recorded PACS credit per projected resident (₹)</p>'+row('PACS',fmt(p.pacs_count))+row('KCC reporting locations',fmt(visible.filter(a=>key(a.taluka,a.village)===villageKey(f)).length))+row('Licensed money lenders',fmt(p.private_lender_count))+'</section></div>',{className:'k-tooltip',sticky:true,opacity:1});}
 }});
 boundaryLayer=L.geoJSON(talukas,{pane:'k-outline',interactive:false,style:{color:'#355b82',weight:1.7,fill:false,dashArray:'6 4'}});
 setLayer(villageLayer,$('k-villages').checked);setLayer(boundaryLayer,$('k-outline').checked);
}
function fitSpatial(){
 const t=$('k-taluka').value,v=$('k-village').value;
 const features=v?villages.features.filter(f=>villageKey(f)===v):t?talukas.features.filter(f=>canonical(f.properties.SUB_DIST)===t):talukas.features;
 if(features.length){const bounds=L.geoJSON({type:'FeatureCollection',features}).getBounds();if(bounds.isValid())map.fitBounds(bounds,{padding:[22,22],maxZoom:14});}
}
function drawLabels(){
 labelLayer.clearLayers();if(!villages)return;const zoom=map.getZoom();
 const items=zoom>=12?($('k-villages').checked?villages.features:[]):($('k-outline').checked?talukas.features:[]);
 for(const f of items){if(zoom>=12&&!selectedSpatial(f))continue;const latlng=point(f);if(!map.getBounds().pad(.1).contains(latlng))continue;
 const name=zoom>=12?f.properties.NAME:canonical(f.properties.SUB_DIST);
 L.marker(latlng,{pane:'k-name',interactive:false,keyboard:false,icon:L.divIcon({className:zoom>=12?'village-name':'taluka-name',html:'<span>'+esc(name)+'</span>',iconSize:[0,0]})}).addTo(labelLayer);}
}
function drawMarker(a,ll){
 const c=categoryOf(a),color=markerColor(c),n=19;
 const marker=L.marker(ll,{pane:'k-marker',title:a.name+' · '+a.branch,keyboard:true,icon:L.divIcon({className:'k-marker',html:'<span class="'+(c==='1'||c==='2'||c==='3'||c==='missing'?'k-light':'')+'" style="background:'+color+'"></span>',iconSize:[n,n],iconAnchor:[n/2,n/2]})});
 marker.bindTooltip(tooltip(a),{className:'k-tooltip',direction:'auto',opacity:1});
 marker.bindPopup(tooltip(a),{className:'k-popup',maxWidth:310});marker.addTo(markerLayer);
}
function drawCluster(group){
 const n=group.items.length,center=map.containerPointToLatLng(L.point(group.x,group.y)),dim=Math.min(40,24+Math.sqrt(n)*2);
 if(n===1){drawMarker(group.items[0],[group.items[0].lat,group.items[0].lon]);return;}
 L.marker(center,{pane:'k-marker',title:n+' bank locations; zoom to expand',icon:L.divIcon({className:'k-cluster',html:'<span>'+n+'</span>',iconSize:[dim,dim],iconAnchor:[dim/2,dim/2]})}).bindTooltip(n+' bank locations · click to expand',{direction:'top'}).on('click',()=>map.setView(center,Math.max(13,map.getZoom()+2))).addTo(markerLayer);
}
function drawMarkers(){
 markerLayer.clearLayers();if(!data||!$('k-branch').checked)return;
 if(map.getZoom()<12){
  const groups=[];
  for(const a of visible){const pt=map.latLngToContainerPoint([a.lat,a.lon]);let g=groups.find(s=>Math.hypot(s.x-pt.x,s.y-pt.y)<40);
   if(!g){g={x:pt.x,y:pt.y,items:[]};groups.push(g);}const n=g.items.length;g.x=(g.x*n+pt.x)/(n+1);g.y=(g.y*n+pt.y)/(n+1);g.items.push(a);}
  groups.forEach(drawCluster);return;
 }
 // Separate collocated branch symbols by screen space, avoiding false surveyed coordinates.
 const grouped=new Map();for(const a of visible){const k=key(a.taluka,a.village);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(a);}
 for(const list of grouped.values()){
  if(list.length===1){drawMarker(list[0],[list[0].lat,list[0].lon]);continue;}
  const center=map.latLngToContainerPoint([list[0].lat,list[0].lon]);
  list.sort((a,b)=>a.id-b.id);
  list.forEach((a,i)=>{const ring=Math.floor(i/10),count=Math.min(10,list.length-ring*10),radius=ring*30+Math.max(25,count*4),angle=2*Math.PI*(i%10)/count-Math.PI/2;
   const ll=map.containerPointToLatLng(L.point(center.x+Math.cos(angle)*radius,center.y+Math.sin(angle)*radius));
   L.polyline([[a.lat,a.lon],ll],{pane:'k-name',interactive:false,color:'#7090aa',weight:.7,opacity:.55}).addTo(markerLayer);drawMarker(a,ll);
  });
 }
}
function incidentMarker(ll,n){if(!n)return;const radius=Math.min(27,9+Math.sqrt(n)*3);L.marker(ll,{pane:'k-incident',interactive:false,keyboard:false,icon:L.divIcon({className:'distress-marker',html:'<span style="width:'+radius*2+'px;height:'+radius*2+'px">'+n+'</span>',iconSize:[radius*2,radius*2],iconAnchor:[radius,radius]})}).addTo(incidentLayer);}
function drawDistress(){
 incidentLayer.clearLayers();const note=$('k-distress-note');note.hidden=!$('k-distress').checked;if(note.hidden)return;
 if(!distress||!annual){note.textContent='Incident data unavailable.';return;}
 const t=$('k-taluka').value,v=$('k-village').value,allowed=a=>!t||t===a,zoom=map.getZoom();
 const nearVillage=zoom>=12||!!v;
 let mapped=0,unmapped=0;
 if(nearVillage){const lookup=new Map(villages.features.map(f=>[villageKey(f),f]));
  for(const a of annual.villages){const k=key(a.taluka,a.name);if(!allowed(a.taluka)||(v&&v!==k))continue;const f=lookup.get(k);if(f){incidentMarker(point(f),a.count);mapped+=a.count;}}
  if(!v)for(const [tal,n] of Object.entries(annual.unmapped))if(allowed(tal))unmapped+=n;
 }else for(const f of talukas.features){const tal=canonical(f.properties.SUB_DIST);if(allowed(tal)){let count=distress.talukas[tal]||0;incidentMarker(point(f),count);mapped+=count-(annual.unmapped[tal]||0);unmapped+=annual.unmapped[tal]||0;}}
 note.textContent=(mapped+unmapped)+' recorded incidents · '+(nearVillage?'Village counts':'Taluka counts')+(unmapped?' · '+unmapped+' awaiting village confirmation':'')+' · independent of bank and performance filters.';
}
function selectedKccSummary(reporting, branches, bank, cat) {
 const groups=reporting.filter(b=>(!bank||b.short===bank)&&(!cat||classify(percentage(b))===cat));
 const selected=new Set(groups.map(b=>b.short));
 const local=branches.filter(a=>a.kcc&&selected.has(a.bank));
 const target=groups.length?groups.reduce((s,b)=>s+b.target_lakh,0):null;
 const achievement=local.length?local.reduce((s,a)=>s+a.kcc.achievement_lakh,0):null;
 const accountRows=local.filter(a=>Number.isFinite(a.kcc.accounts));
 const accounts=accountRows.length?accountRows.reduce((s,a)=>s+a.kcc.accounts,0):null;
 return {target,achievement,accounts,missing:local.length-accountRows.length,local,percent:target>0&&achievement!==null?100*achievement/target:null};
}
function showPortfolio(){
 const bank=$('k-bank').value,cat=$('k-category').value,t=$('k-taluka').value,v=$('k-village').value;
 const {target,achievement,accounts,missing,percent,local}=selectedKccSummary(data.banks,data.branches,bank,cat);
 $('k-target').textContent=target===null?'—':fmt(target,2);
 $('k-target-note').textContent='District consolidated bank targets';
 $('k-achievement').textContent=achievement===null?'—':fmt(achievement,2);
 $('k-achievement-note').textContent='District reported achievement';
 $('k-percent').textContent=percent===null?'—':percent.toFixed(2)+'%';
 $('k-percent-note').textContent='District consolidated achievement';
 $('k-accounts').textContent=accounts===null?'—':fmt(accounts);
 $('k-progress').style.width=Math.min(100,percent||0)+'%';$('k-progress').style.background=markerColor(classify(percent));
 $('k-account-note').textContent=missing?missing+' account value(s) missing':'District reporting records';
 $('k-mapped').textContent=fmt(local.length)+' / '+fmt(data.branches.filter(a=>a.kcc).length);$('k-mapped-note').textContent='District records for selected banks / categories';
 $('portfolio-scope').textContent='Upper KPIs show district-wide consolidated reporting for the selected bank and performance category. Taluka / village selection filters the map, legend and branch table only ('+visible.length+' visible records). PDCCB district portfolio is included in district totals.';
 const chart=$('k-bank-chart');chart.replaceChildren();
 // Display district bank performance only for banks with reporting locations in selected geography/category.
 const spatialBanks=new Set(data.branches.filter(a=>a.kcc&&(!t||a.taluka===t)&&(!v||key(a.taluka,a.village)===v)&&(!cat||categoryOf(a)===cat)).map(a=>a.bank));
 const compare=data.banks.filter(b=>spatialBanks.has(b.short)).sort((a,b)=>percentage(b)-percentage(a));
 for(const b of compare){const n=percentage(b);const btn=document.createElement('button');btn.type='button';btn.className='k-bank-row'+(b.short===bank?' selected':'');btn.title=b.name+' · '+n.toFixed(2)+'% (district bank target)';btn.innerHTML='<span>'+esc(b.short)+'</span><span class="k-bar"><i style="width:'+Math.min(100,n/120*100)+'%;background:'+markerColor(classify(n))+'"></i></span><span>'+n.toFixed(2)+'%</span>';btn.onclick=()=>{$('k-bank').value=$('k-bank').value===b.short?'':b.short;render(false);};chart.append(btn);}
 if(!compare.length)chart.textContent='No reported portfolios in this selection.';
 for(let i=0;i<5;i++)$('k-legend-count-'+i).textContent=visible.filter(a=>categoryOf(a)===String(i)).length;
}
function showRecords(){
 const list=visible;const table=$('k-record-table');table.replaceChildren();
 for(const a of list){const r=a.kcc,tr=document.createElement('tr');tr.innerHTML='<td><strong>'+esc(a.bank)+' · '+esc(a.branch)+'</strong><small>'+esc(a.village)+(r.scope==='district_portfolio'?' · district portfolio':'')+'</small></td><td>'+fmt(r.achievement_lakh,2)+'</td><td>'+fmt(r.accounts)+'</td>';table.append(tr);}
 $('k-record-note').textContent=list.length+' reporting records'+(list.some(a=>a.kcc.scope==='district_portfolio')?' · PDCCB is a district-wide portfolio.':'')+'.';
 if(!list.length){const tr=document.createElement('tr');tr.innerHTML='<td colspan="3">No reporting records in selection.</td>';table.append(tr);}
}
function render(zoom=false){
 if(!data)return;
 const t=$('k-taluka').value,v=$('k-village').value,b=$('k-bank').value,c=$('k-category').value;
 visible=data.branches.filter(a=>a.kcc&&(!t||a.taluka===t)&&(!v||key(a.taluka,a.village)===v)&&(!b||a.bank===b)&&(!c||categoryOf(a)===c));
 $('k-scope').textContent=(t||'Hingoli district')+' · '+visible.length+' mapped KCC reporting records';
 showPortfolio();showRecords();drawPolygons();if(zoom)fitSpatial();drawLabels();drawMarkers();drawDistress();
}
$('k-taluka').onchange=()=>{populateVillages();render(true);};
$('k-village').onchange=()=>render(true);
$('k-bank').onchange=$('k-category').onchange=()=>render(false);
$('k-reset').onclick=()=>{for(const id of ['k-taluka','k-village','k-bank','k-category'])$(id).value='';populateVillages();render(true);};
$('k-branch').onchange=drawMarkers;
$('k-outline').onchange=$('k-villages').onchange=$('k-hover').onchange=()=>{if(data){drawPolygons();drawLabels();}};
$('k-base').onchange=()=>setLayer(tiles,$('k-base').checked);
$('k-distress').onchange=drawDistress;
$('k-export').onclick=()=>{
 if(!data)return;const quote=x=>'"'+String(x??'').replace(/"/g,'""')+'"';
 const rows=[['Bank','Branch','Village','Taluka','IFSC','KCC reporting scope','Reported achievement (lakh)','Reported accounts','Consolidated bank target (lakh)','Consolidated bank achievement (lakh)','Bank achievement percent']];
 for(const a of visible){const b=bankMap.get(a.bank),k=a.kcc;rows.push([a.name,a.branch,a.village,a.taluka,a.ifsc,k?.scope??'No KCC record',k?.achievement_lakh,k?.accounts,k?b.target_lakh:null,k?b.achievement_lakh:null,k?percentage(b).toFixed(2):null]);}
 const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download='hingoli_kcc_filtered.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
};
map.on('zoomend moveend',()=>{if(data){drawLabels();drawMarkers();drawDistress();}});
L.DomEvent.disableClickPropagation($('k-legend'));L.DomEvent.disableScrollPropagation($('k-legend'));if(window.matchMedia('(max-width:700px)').matches)$('k-legend').open=false;
(async()=>{
 try{
  [data,villages,talukas]=await Promise.all([fetchJSON('./kcc_data_v13.json?v=14.0'),fetchJSON('./pacs.geojson?v=14.0'),fetchJSON('./talukas.geojson?v=14.0')]);
  bankMap=new Map(data.banks.map(b=>[b.short,b]));
  const targets=data.banks.reduce((s,b)=>s+b.target_lakh,0),achievement=data.banks.reduce((s,b)=>s+b.achievement_lakh,0);
  if(data.branches.length!==113||data.branches.filter(a=>a.kcc).length!==69||data.banks.length!==17||targets!==142501||Math.abs(achievement-62705.98)>.01)throw Error('KCC source reconciliation failed.');
  $('k-taluka').replaceChildren(new Option('All talukas',''),...[...new Set(data.branches.map(a=>a.taluka))].sort().map(t=>new Option(t,t)));
  $('k-bank').replaceChildren(new Option('All banks',''),...data.banks.map(b=>new Option(b.name,b.short)));
  populateVillages();render(true);
  try{[distress,annual]=await Promise.all([fetchJSON('./farmer_distress_2026.json'),fetchJSON('./farmer_distress_village_annual_2026.json')]);drawDistress();}catch(e){console.warn('Incident overlay:',e.message);}
 }catch(e){$('k-error').hidden=false;$('k-error').textContent='KCC data could not load: '+e.message;}
})();
