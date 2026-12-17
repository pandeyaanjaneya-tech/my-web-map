'use strict';
// Public data: annual taluka counts only. Local data: aggregated village/month counts, outside deploy directory.
const distressLayer=L.layerGroup();
map.createPane('distressCounts');map.getPane('distressCounts').style.zIndex=475;map.getPane('distressCounts').style.pointerEvents='none';
let distressPublic=null,distressLocal=null,localLoadState="loading";
const villageZoom=12;
const dm=$('distress-month'),dt=$('distress-toggle'),ds=$('distress-summary');
const isLocal=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
function incidentCount(a){return dm.value==='all'?a.reduce((s,n)=>s+n,0):(a[Number(dm.value)]||0)}
function distressMarker(latlng,count,label){if(!count)return;const radius=Math.min(31,9+Math.sqrt(count)*3.6);const intensity=$('distress-mode').value==='combined';if(intensity)L.circleMarker(latlng,{pane:'distressCounts',radius:radius*1.7,stroke:false,fillColor:'#c45c46',fillOpacity:.13,interactive:false}).addTo(distressLayer);L.marker(latlng,{pane:'distressCounts',interactive:false,keyboard:false,icon:L.divIcon({className:'distress-marker',html:`<span style="width:${radius*2}px;height:${radius*2}px" title="${esc(label)}">${count}</span>`,iconSize:[radius*2,radius*2],iconAnchor:[radius,radius]})}).addTo(distressLayer)}
function centroid(f){const p=f.properties||{};if(Number.isFinite(p.label_lat)&&Number.isFinite(p.label_lon))return [p.label_lat,p.label_lon];const c=turf.centerOfMass(f).geometry.coordinates;return [c[1],c[0]]}
function redrawDistress(){distressLayer.clearLayers();$('distress-controls').hidden=!dt.checked;if(!dt.checked){if(map.hasLayer(distressLayer))map.removeLayer(distressLayer);return;}if(!map.hasLayer(distressLayer))distressLayer.addTo(map);if(!distressPublic){ds.textContent='Overlay data unavailable or loading.';return;}
 const villageView=!!distressLocal&&map.getZoom()>=villageZoom;const selected=$('taluka').value;const allowed=t=>!selected||selected===t;
 let total=0,unmapped=0;
 if(distressLocal){for(const a of distressLocal.villages)if(allowed(a.taluka))total+=incidentCount(a.months);for(const [t,a] of Object.entries(distressLocal.unmapped))if(allowed(t)){const n=incidentCount(a);unmapped+=n;total+=n;}}
 else for(const [t,n] of Object.entries(distressPublic.talukas))if(allowed(t))total+=n;
 if(villageView){const lookup=new Map(records.map(r=>[r.taluka+'|'+r.name,r]));for(const a of distressLocal.villages){if(!allowed(a.taluka))continue;const r=lookup.get(a.taluka+'|'+a.name);if(r)distressMarker(centroid(r.f),incidentCount(a.months),a.name);}}
 else{for(const f of boundary||[]){const t=canonical(get(f.properties,'SUB_DIST','NAME','sdtname'));if(!allowed(t))continue;let count=distressPublic.talukas[t]||0;if(distressLocal&&dm.value!=='all'){count=distressLocal.villages.filter(a=>a.taluka===t).reduce((s,a)=>s+incidentCount(a.months),0)+incidentCount(distressLocal.unmapped[t]||Array(12).fill(0));}distressMarker(centroid(f),count,t);}}
 ds.textContent=`${total} recorded incidents · ${villageView?'Village counts': 'Taluka counts'}${distressLocal?` · ${unmapped} awaiting village confirmation`:(isLocal ? ' · Village data unavailable: start server from extracted parent folder (START_DASHBOARD.bat).' : ' · Public aggregate only; village counts are private.')} · Zoom ${map.getZoom()} (village view from ${villageZoom}) · Latest incident: ${distressPublic.latestIncidentDate}. Counts are independent of financial facility filters. Marker halos indicate relative count, not a statistical density estimate.`;
}
for(const el of [dt,dm,$('distress-mode'),$('taluka')])el.addEventListener('change',redrawDistress);$('clear').addEventListener('click',redrawDistress);map.on('zoomend',redrawDistress);
(async()=>{try{distressPublic=await fetchJson('./farmer_distress_2026.json');if(isLocal){try{const data=await fetchJson('../local-only/village_counts.json');if(!Array.isArray(data.villages)||!data.unmapped)throw Error('Invalid local aggregate data');distressLocal=data;localLoadState='ready';}catch(e){localLoadState='unavailable';console.warn('Local village overlay unavailable:',e.message);}}else localLoadState='public';if(distressLocal){for(let i=0;i<12;i++)dm.add(new Option(new Date(2026,i,1).toLocaleString('en',{month:'long'}),String(i)));}else dm.disabled=true;redrawDistress();}catch(e){ds.textContent='Overlay data could not load.';}})();
