'use strict';
// Public: annual counts only, loaded automatically. Monthly detail remains local.
const distressLayer=L.layerGroup();
map.createPane('distressCounts');map.getPane('distressCounts').style.zIndex=475;map.getPane('distressCounts').style.pointerEvents='none';
let distressPublic=null,distressDetail=null,distressMonthly=false,distressError='';
const villageZoom=12;
const dm=$('distress-month'),dt=$('distress-toggle'),ds=$('distress-summary');
const isLocal=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const sum=a=>a.reduce((s,n)=>s+n,0);
const incidentCount=a=>Array.isArray(a)?(dm.value==='all'?sum(a):(a[Number(dm.value)]||0)):a;
function distressMarker(latlng,count,label){if(!count)return;const radius=Math.min(31,9+Math.sqrt(count)*3.6);const intensity=$('distress-mode').value==='combined';if(intensity)L.circleMarker(latlng,{pane:'distressCounts',radius:radius*1.7,stroke:false,fillColor:'#c45c46',fillOpacity:.13,interactive:false}).addTo(distressLayer);L.marker(latlng,{pane:'distressCounts',interactive:false,keyboard:false,icon:L.divIcon({className:'distress-marker',html:`<span style="width:${radius*2}px;height:${radius*2}px" title="${esc(label)}">${count}</span>`,iconSize:[radius*2,radius*2],iconAnchor:[radius,radius]})}).addTo(distressLayer)}
function centroid(f){const p=f.properties||{};if(Number.isFinite(p.label_lat)&&Number.isFinite(p.label_lon))return [p.label_lat,p.label_lon];const c=turf.centerOfMass(f).geometry.coordinates;return [c[1],c[0]]}
function redrawDistress(){
  distressLayer.clearLayers();$('distress-controls').hidden=!dt.checked;
  if(!dt.checked){if(map.hasLayer(distressLayer))map.removeLayer(distressLayer);return;}
  if(!map.hasLayer(distressLayer))distressLayer.addTo(map);
  if(!distressPublic){ds.textContent=distressError||'Loading incident counts…';return;}
  const villageView=!!distressDetail&&map.getZoom()>=villageZoom;
  const selected=$('taluka').value,allowed=t=>!selected||selected===t;
  const totals=Object.fromEntries(Object.keys(distressPublic.talukas).map(t=>[t,0]));
  let unmapped=0;
  if(distressDetail){
    for(const a of distressDetail.villages)totals[a.taluka]+=incidentCount(a.count);
    for(const [t,a] of Object.entries(distressDetail.unmapped)){const n=incidentCount(a);totals[t]+=n;if(allowed(t))unmapped+=n;}
  }else Object.assign(totals,distressPublic.talukas);
  const total=Object.entries(totals).filter(([t])=>allowed(t)).reduce((s,[,n])=>s+n,0);
  if(villageView){
    const lookup=new Map(records.map(r=>[JSON.stringify([r.taluka,r.name]),r]));
    for(const a of distressDetail.villages){if(!allowed(a.taluka))continue;const r=lookup.get(JSON.stringify([a.taluka,a.name]));if(r)distressMarker(centroid(r.f),incidentCount(a.count),a.name);}
  }else{
    for(const f of boundary||boundaryDerived||[]){const t=canonical(get(f.properties,'SUB_DIST','NAME','sdtname'));if(allowed(t))distressMarker(centroid(f),totals[t]||0,t);}
  }
  const through=distressPublic.latestIncidentDate ? new Date(distressPublic.latestIncidentDate+'T00:00:00Z').toLocaleString('en',{month:'long',year:'numeric',timeZone:'UTC'}) : '2026';
  ds.textContent=`${total} recorded incidents · ${villageView?'Village counts':'Taluka counts'}${distressDetail?` · ${unmapped} awaiting village confirmation`:' · '+(distressError||'Loading village counts…')} · ${distressMonthly&&dm.value!=='all'?'Selected month':'2026 recorded totals through '+through} · Zoom ${map.getZoom()} (village view from ${villageZoom}). Counts are independent of financial facility filters. Marker halos indicate relative counts, not statistical density.`;
}
for(const el of [dt,dm,$('distress-mode'),$('taluka')])el.addEventListener('change',redrawDistress);
$('clear').addEventListener('click',redrawDistress);map.on('zoomend',redrawDistress);

function validateDistress(data,monthly=false){
  const fail=msg=>{throw new Error(msg);};
  if(!data||!Array.isArray(data.villages)||!data.unmapped||typeof data.unmapped!=='object'||Array.isArray(data.unmapped)||(!monthly&&data.year!==distressPublic.year))fail('Invalid incident count data.');
  const expected=distressPublic.talukas;
  const keys=new Set(records.map(r=>JSON.stringify([r.taluka,r.name])));
  const used=new Set(),totals=Object.fromEntries(Object.keys(expected).map(t=>[t,0]));
  const validNumber=n=>Number.isSafeInteger(n)&&n>=0;
  const validCount=a=>monthly?Array.isArray(a)&&a.length===12&&a.every(validNumber):validNumber(a);
  const annual=a=>monthly?sum(a):a;
  const exists=t=>Object.prototype.hasOwnProperty.call(expected,t);
  const villages=[];
  for(const a of data.villages){
    const count=monthly?a?.months:a?.count;
    if(!a||!exists(a.taluka)||typeof a.name!=='string'||!validCount(count))fail('Invalid village incident count.');
    const key=JSON.stringify([a.taluka,a.name]);
    if(!keys.has(key)||used.has(key))fail('Village mismatch or duplicate: '+a.name+' / '+a.taluka);
    used.add(key);totals[a.taluka]+=annual(count);
    villages.push({taluka:a.taluka,name:a.name,count:monthly?count.slice():count});
  }
  const unmapped=Object.create(null);
  for(const [t,a] of Object.entries(data.unmapped)){
    if(!exists(t)||!validCount(a))fail('Invalid unmatched village counts.');
    totals[t]+=annual(a);unmapped[t]=monthly?a.slice():a;
  }
  for(const [t,n] of Object.entries(expected))if(totals[t]!==n)fail('Taluka total mismatch: '+t+'.');
  if(Object.values(unmapped).reduce((s,a)=>s+annual(a),0)!==distressPublic.unmatchedVillageCount)fail('Unmatched village count does not reconcile.');
  return {villages,unmapped};
}
function verifyMonthlyMatchesAnnual(monthly,annual){
  const lookup=new Map(annual.villages.map(a=>[JSON.stringify([a.taluka,a.name]),a.count]));
  return monthly.villages.length===lookup.size&&monthly.villages.every(a=>lookup.get(JSON.stringify([a.taluka,a.name]))===sum(a.count))&&Object.keys(distressPublic.talukas).every(t=>sum(monthly.unmapped[t]||[])===(annual.unmapped[t]||0));
}
(async()=>{
  try{
    distressPublic=await fetchJson('./farmer_distress_2026.json');
    if(!await villageDataReady)throw Error('Village map data unavailable.');
    distressDetail=validateDistress(await fetchJson('./farmer_distress_village_annual_2026.json'));
    redrawDistress();
    if(isLocal){
      try{
        const monthly=validateDistress(await fetchJson('../local-only/village_counts.json'),true);
        if(!verifyMonthlyMatchesAnnual(monthly,distressDetail))throw Error('Monthly totals do not match annual village totals.');
        distressDetail=monthly;distressMonthly=true;
        for(let i=0;i<12;i++)dm.add(new Option(new Date(2026,i,1).toLocaleString('en',{month:'long'}),String(i)));
        dm.disabled=false;$('distress-month-control').hidden=false;
      }catch(e){console.warn('Optional local month counts unavailable:',e.message);}
    }
    redrawDistress();
  }catch(e){
    distressError='Village incident data unavailable: '+e.message;
    redrawDistress();
  }
})();
