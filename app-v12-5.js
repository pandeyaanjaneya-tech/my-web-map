'use strict';

const $ = id => document.getElementById(id);
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const present = x => x != null && !['','null','none','na','n/a','nan','-','0','no pacs','not available'].includes(String(x).trim().toLowerCase());
const norm = x => String(x ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const fmt = x => Number(x).toLocaleString('en-IN');
const show = x => present(x) || x === 0 ? esc(x) : '—';

const map = L.map('map').setView([19.72, 77.15], 9);
const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '© OpenStreetMap contributors'
}).addTo(map);

map.createPane('talukas');
map.getPane('talukas').style.zIndex = 450;
map.getPane('talukas').style.pointerEvents = 'none';
map.createPane('names');
map.getPane('names').style.zIndex = 460;
map.getPane('names').style.pointerEvents = 'none';

let raw = [];
let boundary = null;
let polygons = null;
let villageHoverLayers = [];
let outlines = null;
let boundaryDerived = null;
let records = [];
let filtered = [];
let fields = {};
const names = L.layerGroup().addTo(map);

const aliases = {
  nameField: ['NAME','village_name','village','villname','VIL_NAME'],
  talukaField: ['SUB_DIST','sdtname','taluka','taluka_name','subdistrict','sub_dist_name','tehsil','block','SUB_DISTRICT'],
  regField: ['Reg. No.','PACS Registration No','reg_no','registration_number','pacs'],
  dateField: ['Reg. Date','reg_date','registration_date']
};

const get = (p, ...keys) => {
  for (const k of keys) {
    const found = Object.keys(p).find(x => norm(x) === norm(k));
    if (found !== undefined && p[found] != null && p[found] !== '') return p[found];
  }
  return null;
};

const canonical = t => ({
  aundha: 'Aundha (Nagnath)',
  aundhanagnath: 'Aundha (Nagnath)',
  kalmnuri: 'Kalamnuri',
  kalamnuri: 'Kalamnuri',
  basmat: 'Basmath',
  basmath: 'Basmath',
  sengaon: 'Sengaon',
  hingoli: 'Hingoli'
}[norm(t)] || String(t || 'Unmapped taluka'));

function chooseFields() {
  const keys = [...new Set(raw.flatMap(f => Object.keys(f.properties || {})))];
  for (const [id, candidates] of Object.entries(aliases)) {
    fields[id] = candidates.map(a => keys.find(k => norm(k) === norm(a))).find(Boolean) || '';
  }
}

function valid(data) {
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
    throw Error('Expected a GeoJSON FeatureCollection');
  }
  return data.features.filter(f => ['Polygon', 'MultiPolygon'].includes(f?.geometry?.type) && f.geometry.coordinates?.length);
}

function assignTaluka(f) {
  if (!boundary || !window.turf) return '';
  try {
    const pt = turf.pointOnFeature(f);
    const b = boundary.find(t => turf.booleanPointInPolygon(pt, t));
    return b ? get(b.properties || {}, 'sdtname', 'SUB_DIST', 'taluka', 'taluka_name', 'NAME', 'name', 'tehsil') : '';
  } catch {
    return '';
  }
}

function categoryOf(r) {
  const lenders = Number(get(r.p, 'private_lender_count', 'Private Lenders') || 0);
  const hasLenders = Number.isFinite(lenders) && lenders > 0;
  const hasPacs = r.recorded;
  const hasBanks = Number(get(r.p, 'bank_count', 'total_banks') || 0) > 0;

  if (hasPacs && hasBanks && hasLenders) return 'PACS + Bank + Private Lender';
  if (hasPacs && hasBanks) return 'PACS + Bank';
  if (hasPacs && hasLenders) return 'PACS + Private Lender';
  if (hasBanks && hasLenders) return 'Bank + Private Lender';
  if (hasPacs) return 'Only PACS';
  if (hasBanks) return 'Only Bank';
  if (hasLenders) return 'Only Private Lender';
  return 'No recorded facility';
}

function categoryStyle(category) {
  const styles = {
    'Only PACS': { fillColor: '#1B7837', color: '#222222', weight: 0.8, fillOpacity: 0.82 },
    'No recorded facility': { fillColor: '#F8FAFC', color: '#CBD5E1', weight: 0.6, fillOpacity: 0.85 },
    'PACS + Bank': { fillColor: '#0072B2', color: '#222222', weight: 0.8, fillOpacity: 0.82 },
    'PACS + Bank + Private Lender': { fillColor: '#6A3D9A', color: '#222222', weight: 0.8, fillOpacity: 0.82 },
    'PACS + Private Lender': { fillColor: '#009E73', color: '#222222', weight: 0.8, fillOpacity: 0.82 },
    'Only Bank': { fillColor: '#E69F00', color: '#222222', weight: 0.8, fillOpacity: 0.82 },
    'Only Private Lender': { fillColor: '#D55E00', color: '#222222', weight: 0.8, fillOpacity: 0.82 },
    'Bank + Private Lender': { fillColor: '#CC79A7', color: '#222222', weight: 0.8, fillOpacity: 0.82 }
  };
  return styles[category] || styles['No recorded facility'];
}

function rebuild() {
  boundaryDerived = null;
  records = raw.map((f, i) => {
    const p = f.properties || {};
    const reg = p[fields.regField];
    const regs = present(reg) ? String(reg).split(/[;,\n]+/).map(s => s.trim()).filter(present) : [];
    const taluka = canonical(p[fields.talukaField] || assignTaluka(f));
    const bankCount = Number(get(p, 'bank_count', 'total_banks') || 0);
    return {
      f,
      p,
      i,
      name: String(p[fields.nameField] || 'Unnamed village'),
      taluka,
      reg,
      regs,
      date: p[fields.dateField],
      recorded: Array.isArray(p.pacs_records) ? p.pacs_records.length > 0 : regs.length > 0,
      bankCount,
      category: ''
    };
  }).map(r => ({ ...r, category: categoryOf(r) }));

  const ts = [...new Set(records.map(r => r.taluka))].sort();
  $('taluka').replaceChildren(new Option('All talukas', ''), ...ts.map(t => new Option(t, t)));
  populateVillages();
  $('search').value = '';
  $('status').value = '';
  render(true);
  if (!fields.regField) throw Error('Registration field not found in bundled dataset.');
}

function populateVillages() {
  const t = $('taluka').value;
  const rr = records.filter(r => !t || r.taluka === t).sort((a, b) => a.name.localeCompare(b.name));
  $('village').replaceChildren(new Option('All villages', ''), ...rr.map(r => new Option(r.name + (t ? '' : ' · ' + r.taluka), String(r.i))));
}

function style(r) {
  return categoryStyle(r.category);
}

function bankFilterHighlightStyle() {
  return { fillColor: '#F4B6C2', color: '#A64D79', weight: 1.2, fillOpacity: 0.88 };
}

function profile(r) {
  const p=r.p, row=(a,b)=>`<div class="row"><span>${esc(a)}</span><span>${b}</span></div>`;
  const rr=Array.isArray(p.pacs_records)?p.pacs_records:[];
  const top=`<div class="top"><h3>${esc(r.name)}</h3>${row('Total Population (2011)',p.population_status==='Uninhabited'?'0 (Uninhabited)':Number.isFinite(p.Population)?fmt(p.Population):'Not supplied / unmatched')}</div>`;
  if(r.category==='No recorded facility') return `<div class="profilecard empty-profile">${top}</div>`;
  const banks=p.Banks?String(p.Banks).split(',').map(b=>`<span class="bank-chip">${esc(b.trim())}</span>`).join(' '):'No recorded branch';
  // User instructed lakh presentation. Source numbers are taken as already in lakhs; no scaling.
  const agriCredit=(key)=>{const v=p[key];return typeof v==='number'&&Number.isFinite(v)?'₹ '+v.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})+' Lakh':rr.some(x=>x.credit_status!=='Matched')?'Review required / incomplete':'Not supplied';};
  return `<div class="profilecard">${top}
  ${row('PACS',rr.length?esc(rr.length):'No Excel record')}
  ${rr.map((x,i)=>row('Reg. No. / Date'+(rr.length>1?' '+(i+1):''),show(x.registration)+' · '+show(x.date)+(x.credit_status!=='Matched'?' (review)':''))).join('')}
  ${row('Banks',banks)}${row('Private Lenders',p.private_lender_count==null?'Not supplied':esc(p.private_lender_count))}
  ${row('Kharif Agri-Credit 2025–26',agriCredit('Agri Kharif 2025-26'))}${row('Rabi Agri-Credit 2025–26',agriCredit('Agri Rabi 2025-26'))}${row('Kharif Agri-Credit 2026–27',agriCredit('Agri Kharif 2026-27'))}${row('Rabi Agri-Credit 2026–27',agriCredit('Agri Rabi 2026-27'))}</div>`;
}

function sumField(rr, ...keys) {
  const vals = rr.map(r => get(r.p, ...keys));
  if (!vals.length) return '0';
  if (vals.some(v => v == null || v === '' || !Number.isFinite(Number(v)))) return '—';
  return fmt(vals.reduce((s, v) => s + Number(v), 0));
}

// Toggle only village information, not the map, filters or distress overlay.
function syncVillageHover(entry) {
  const {layer, record, currentStyle} = entry;
  if ($('village-hover').checked) {
    if (!layer.getTooltip()) layer.bindTooltip(profile(record), {
      sticky: true, direction: 'auto', className: 'profile', opacity: 1
    });
  } else {
    if (layer.getTooltip()) {
      layer.closeTooltip();
      layer.unbindTooltip();
    }
    layer.setStyle(currentStyle);
  }
}
function updateVillageHover() {
  villageHoverLayers.forEach(syncVillageHover);
  $('village-hover-hint').textContent = $('village-hover').checked
    ? 'Hover over a village polygon for details'
    : 'Village hover information off';
}

function render(zoom = false) {
  const t = $('taluka').value;
  const v = $('village').value;
  const q = $('search').value.trim().toLowerCase();
  const s = $('status').value;

  const bankHighlightMode = (s === 'any-bank' || s === 'Villages with Banks');
  filtered = records.filter(r => {
    const statusMatch = !s || (
      bankHighlightMode
        ? Number(r.p.bank_count ?? r.bankCount ?? 0) > 0
        : s === r.category
    );
    return (!t || r.taluka === t) &&
      (!v || String(r.i) === v) &&
      (!q || `${r.name} ${r.reg ?? ''}`.toLowerCase().includes(q)) &&
      statusMatch;
  });

  if (polygons) map.removeLayer(polygons);
  polygons = L.featureGroup();
  villageHoverLayers = [];
  for (const r of filtered) {
    const currentStyle = bankHighlightMode ? bankFilterHighlightStyle() : style(r);
    L.geoJSON(r.f, {
      style: () => currentStyle,
      onEachFeature: (_f, l) => {
        const entry = {layer: l, record: r, currentStyle};
        villageHoverLayers.push(entry);
        syncVillageHover(entry);
        l.on('mouseover', () => {
          if ($('village-hover').checked) l.setStyle({ color: '#7F1D5A', weight: Math.max(currentStyle.weight + 1.0, 2), fillOpacity: 0.96 });
        });
        l.on('mouseout', () => l.setStyle(currentStyle));
      }
    }).addTo(polygons);
  }
  polygons.addTo(map);

  if (zoom && polygons.getBounds().isValid()) {
    map.fitBounds(polygons.getBounds(), { padding: [22, 22], maxZoom: 14 });
  }

  const n = filtered.length;
  const pacsCount = filtered.filter(r => r.recorded).length;
  const noPacsCount = n - pacsCount;
  const pct = n ? (100 * pacsCount / n) : 0;

  $('total').textContent = fmt(n);
  const societies = filtered.reduce((a,r)=>a+(Array.isArray(r.p.pacs_records)?r.p.pacs_records.length:r.regs.length),0);
  $('served').textContent = fmt(societies);
  $('unserved').textContent = fmt(noPacsCount);
  $('pacsArithmetic').textContent = societies !== pacsCount ? 'Villages minus PACS records: '+fmt(n-societies)+' (arithmetic only)' : '';
  $('banks').textContent = sumField(filtered, 'bank_count', 'total_banks');
  $('lenders').textContent = sumField(filtered, 'private_lender_count');
  $('scope').textContent = (t || 'Hingoli district') + ' · ' + fmt(n) + ((s === 'any-bank' || s === 'Villages with Banks') ? ' villages with banks' : ' village features');
  $('bar').style.width = pct + '%';
  $('coverage').textContent = n ? `${pct.toFixed(1)}% · ${fmt(pacsCount)} of ${fmt(n)} village features with recorded PACS registration` : 'No matching villages';

  $('comparison').innerHTML = [...new Set(filtered.map(r => r.taluka))].sort().map(tal => {
    const a = filtered.filter(r => r.taluka === tal);
    const b = a.filter(r => r.recorded).length;
    return `<div class="compare"><span>${esc(tal)}</span><div class="progress"><div style="width:${a.length ? (100 * b / a.length) : 0}%"></div></div><span>${b} / ${a.length}</span></div>`;
  }).join('');

  drawBoundaries();
  drawLabels();
  if(typeof redrawDistress==='function') redrawDistress();
}

function drawBoundaries() {
  if (outlines) map.removeLayer(outlines);
  if (!$('outline').checked) return;
  let features = boundary || boundaryDerived;
  if (!features && window.turf) {
    features = [];
    for (const t of new Set(records.map(r => r.taluka))) {
      if (t === 'Unmapped taluka') continue;
      try {
        const a = records.filter(r => r.taluka === t).map(r => r.f);
        const u = a.length === 1 ? a[0] : turf.union(turf.featureCollection(a));
        if (u) features.push(u);
      } catch {}
    }
    boundaryDerived = features;
  }
  if (features?.length) {
    outlines = L.geoJSON({ type: 'FeatureCollection', features }, {
      pane: 'talukas',
      interactive: false,
      style: { color: '#355b82', weight: 1.9, fill: false, dashArray: '6 4', opacity: 0.9 }
    }).addTo(map);
  }
}

function drawLabels() {
  names.clearLayers();
  const z = map.getZoom();
  const items = z >= 12
    ? filtered.map(r => ({ f: r.f, name: r.name }))
    : z <= 10 && $('outline').checked
      ? (boundary || []).map(f => ({ f, name: canonical(get(f.properties, 'SUB_DIST', 'NAME')) }))
      : [];

  for (const item of items) {
    const p = item.f.properties || {};
    let ll;
    if (Number.isFinite(p.label_lat) && Number.isFinite(p.label_lon)) {
      ll = [p.label_lat, p.label_lon];
    } else if (window.turf) {
      const c = turf.centroid(item.f).geometry.coordinates;
      ll = [c[1], c[0]];
    } else {
      continue;
    }
    L.marker(ll, {
      pane: 'names',
      interactive: false,
      keyboard: false,
      icon: L.divIcon({
        className: z >= 12 ? 'village-name' : 'taluka-name',
        html: '<span>' + esc(item.name) + '</span>',
        iconSize: [0, 0]
      })
    }).addTo(names);
  }
}

async function load(data, source) {
  raw = valid(data);
  if (!raw.length) throw Error('No polygon features found');
  boundaryDerived = null;
  chooseFields();
  $('message').hidden = true;
  $('message').textContent = '';
  rebuild();
}

async function fetchJson(url) {
  const r = await fetch(url, {cache: 'no-store'});
  if (!r.ok) throw Error('HTTP ' + r.status);
  return r.json();
}

$('taluka').onchange = () => { populateVillages(); render(true); };
$('village').onchange = () => render(true);
$('status').onchange = () => render(true);
$('search').oninput = () => render(false);
$('clear').onclick = () => {
  $('taluka').value = '';
  populateVillages();
  $('status').value = '';
  $('search').value = '';
  render(true);
};
$('base').onchange = () => { $('base').checked ? tiles.addTo(map) : map.removeLayer(tiles); };
$('outline').onchange = () => { drawBoundaries(); drawLabels(); };
$('village-hover').onchange = updateVillageHover;
updateVillageHover();
$('export').onclick = () => {
  const keys = [...new Set(filtered.flatMap(r => Object.keys(r.p)))];
  const quote = x => '"' + String(x ?? '').replace(/"/g, '""') + '"';
  const csv = [['Dashboard village', 'Dashboard taluka', ...keys], ...filtered.map(r => [r.name, r.taluka, ...keys.map(k => typeof r.p[k]==='object' && r.p[k]!==null ? JSON.stringify(r.p[k]) : r.p[k])])]
    .map(a => a.map(quote).join(','))
    .join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'hingoli_financial_filtered.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const villageDataReady = (async () => {
  try { boundary = valid(await fetchJson('./talukas.geojson')); } catch {}
  try {
    await load(await fetchJson('./pacs.geojson'), 'Local integrated PACS + Bank dataset');
    return true;
  } catch (err) {
    $('message').hidden = false;
    $('message').textContent = 'Bundled village dataset could not load: '+err.message+' . Serve this folder over HTTP.';
    return false;
  }
})();

map.on('zoomend', drawLabels);

// V10: keep legend interaction separate from map navigation.
const legendElement = $('map-legend');
L.DomEvent.disableClickPropagation(legendElement);
L.DomEvent.disableScrollPropagation(legendElement);
if (window.matchMedia('(max-width: 700px)').matches) legendElement.open = false;
