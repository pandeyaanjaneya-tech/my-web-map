# Hingoli Financial GIS V14.0 — GitHub Pages deployment
## Deploy V14.0
Extract this ZIP directly into the existing GitHub Pages publishing folder (where index.html and kcc.html already reside). Replace the supplied files together and commit. Keep .nojekyll. Wait for Pages to deploy successfully, then check V14.0 beside the navigation tabs. Opening locally is optional: run `python -m http.server 8000` inside the extracted folder. This GitHub package contains annual incident aggregates only. No upload is needed.

The following version history describes earlier releases; V14.0 supersedes older installation and account figures.

## Version 8 focus
- Government-style portal header and footer layout
- Updated map symbology using the user-provided 8-category color scheme
- Existing integrated datasets and dashboard behavior retained from V7 unless noted otherwise

## Included data and logic
- 701 village polygons
- 413 PACS Excel rows integrated into the master dataset
- 112 bank branches mapped in V12; 113 in V13 after DCB addition
- 86 licensed money lender records mapped
- Census 2011 population mapped for all 701 villages

## Notes
- Agri-credit values are displayed in lakhs as instructed.
- Some PACS credit rows remain flagged in the audit files and are withheld where required.
- This package includes `hero-reference.webp` as the header background image.

## V9
Compact header, no header data-source panel, regular-weight taluka labels and refreshed KPI cards. Map data and JavaScript unchanged from V8. Header uses a cropped landscape asset to avoid duplicate text.

## Version 10
Facility legend moved to the map upper-right corner, collapsible, initially collapsed on small screens. All V9 data and map classification retained.

## V11 — Farmer suicide incident overlay
The overlay defaults OFF. Enable under Agricultural Distress. The source contains 76 recorded incidents; three have unresolved village qualifiers and are included in taluka totals. Source reporting month differs from actual incident month for 35 records; optional localhost month filtering uses actual incident dates. Latest recorded incident date is 2026-11-29, not a confirmed year-end reporting cutoff. No cause field is present. Existing financial filters do not filter distress counts (taluka selection does). Review existing financial audit files for public disclosure approval independently.

## V12 update
- Added a new Facility Category filter option: `Villages with Banks`
- This shows all villages having one or more bank branches, regardless of PACS or private lender status.

## V12.1
Bank filter uses an explicit stable option value and reads bank_count directly. New script filename avoids stale browser caches. Extract into a fresh folder.

- In the `Villages with Banks` filter, all matched villages are highlighted with a single light pink color for easier reading.

## V12.3
Corrected launch instructions and explicit overlay data/zoom status. Village zoom threshold remains 12.


## V12.5 — Village hover control
Under Map Layers, Village information on hover is ON by default. Turn OFF to close and disable village tooltip information and hover highlighting without changing the map extent or existing filters.

## V12.6 — Automatic incident counts on GitHub and localhost
Enable Farmer Suicide Incidents – 2026. Annual taluka counts appear below zoom 12; at zoom 12 and above, the published annual village counts appear automatically. No file selection, upload, or other viewer action is required. A separate annual village JSON contains only village name, taluka, annual count and unmapped aggregates. The 3 unresolved cases are included in taluka totals but not assigned to a village marker. Counts are independent of financial facility filters; taluka selection is respected.
Host only the contents of hingoli-dashboard/ on GitHub Pages (or extract the GitHub deployment ZIP there); include the new distress-v12-6.js and farmer_distress_village_annual_2026.json. Do not publish local-only/, which contains finer monthly counts and a matching audit. If running the full package from the parent directory using python -m http.server 8000 --bind 127.0.0.1, localhost automatically loads the monthly aggregates when available. Public hosting shows annual counts only, without personal records or month-level village data. Review the annual count disclosure before publication. Refresh after deployment.


## V13.0 — KCC performance monitoring
Open index.html for the existing financial GIS (now 113 branches including user-confirmed DCB Hingoli); use the KCC Performance tab for the new independent module. KCC source: Branchwise kcc (4)-Data.xlsx, Sheet1 (amounts in lakh; reporting period not specified). 69 KCC reporting rows matched to 32 villages, 17 bank portfolios. DCB added with no invented IFSC. PDCCB's district portfolio is managed at Hingoli and is displayed there, not treated as local village-only credit. Bank targets are consolidated; each reporting marker inherits its bank-wide performance colour. Branch-wise target percentages cannot be calculated. Nonreporting locations are grey, not zero. At default zoom, nearby markers group with a neutral count. Zoom 12+ separates same-village markers around the village centroid, not surveyed locations. KCC branch details appear on hover and click. The KCC annual distress overlay is independent, with three unmatched incidents accounted for at taluka level. Financial module retains its previous local-only month filter.
Target and achievement totals aggregate each reporting bank once. Bank and category filters constrain portfolio KPIs; taluka and village filters constrain visible locations and records only. The district totals are target 142501 lakh, achievement 62705.98 lakh, 44.00%, and 77818 reported accounts (BOB account count missing). SBI's actual 17 rows sum to 14935, as in its Excel subtotal; the earlier 16209 included 1274 accounts of CBI, IB and PNB in error. UCO branch sum 370 supersedes the workbook subtotal 293. The grand account count in the source contains a formula error; totals in the module are recalculated from individual reporting rows.
Deploy only hingoli-dashboard contents (or use the separate GitHub ZIP). Do not publish local-only/ or source workbooks. No changes to PACS records have been made while the Kanka confirmation remains pending.


## V13.1 — Projected 2026 population
Source: Hingoli_Village_Wise_Population_2026.xlsx, Village population and Taluka summary worksheets. Matched all 701 locality records one-to-one on taluka + exact village name; taluka spelling aliases standardized for matching only (Basmath/Basmat, Kalmnuri/Kalamnuri, Aundha/Aundha (Nagnath)). All 2011 population values and source statuses are unchanged and agree with the workbook. The new property Population_2026 is the exact workbook projected integer. Projection estimate for 1 March 2026 uses the uniform district multiplier 1,391,000 / 1,177,345 = 1.181471871 (18.1472% cumulative growth from 2011), rounded per locality to the nearest person. The 701 mapped localities sum to 1,092,400 in 2011 and 1,290,640 projected for 2026 (increase 198,240). This is not the official whole-district population or a new village census; the 32 uninhabited records remain zero. See population_2026_match_audit.csv for the one-to-one join and source rows. Both the financial infrastructure hover card and KCC village hover card display the new value directly below Total Population (2011). Existing PACS, bank, credit, KCC, and distress data and functionality are retained. For incremental deployment, replace pacs.geojson, index.html, kcc.html, add app-v13-1.js and kcc-v13-1.js and the audit CSV; optionally update README.md. If you independently updated KCC account data after V13.0, keep your current kcc_data_v13.json rather than overwriting it with the V13.0 baseline copy.


## V13.2 — KCC reporting-only view and village credit per head
KCC map, table, chart selection, category legend and CSV export are limited to the 69 KCC reporting locations; the original 113 bank locations remain unchanged in the Financial Infrastructure module and KCC source JSON. The visible-count KPI shows selected reports / 69. With spatial filters, achievement and accounts are calculated directly from selected local branch rows. District-wide PDCCB portfolio is shown at its reporting location but not attributed to Hingoli taluka or village KPIs; its values are separately identified in the scope note. Taluka/village targets and target achievement are N/A because source targets are consolidated by bank. District mode retains summed bank targets, branch achievements and accounts and calculated achievement percentage. Marker colours remain bank-level grouping, not branch-level target performance. Credit per Head (2025–26) is the sum of recorded Kharif and Rabi PACS agri-credit in lakhs × 100000 / Projected Population (2026), rounded to nearest rupee per resident. Missing seasonal credit, invalid/zero population or negative credit returns N/A; no credit records are imputed. This is not a percentage or an individual farmer's credit. No population or underlying KCC data have been changed. To preserve independent BOB or other updates made to kcc_data_v13.json, retain your current JSON when deploying the new scripts and HTML.

## V13.3 — Hover clarity and Bank of Baroda accounts
Both village hover cards show Census 2011, projected population 2026 and credit per head (2025–26). Financial cards now use contrasting rows directly below the village name, including localities with no recorded facilities. New script and CSS names, versioned data URLs and a visible V13.3 release label help identify stale GitHub deployments. A missing projected population warning identifies an outdated dataset without suppressing the map.
The 701 projected populations are unchanged from V13.1. Of 412 unique villages with PACS records, 372 have both numeric seasons and positive projected population, 8 lack Rabi, 30 populated villages lack both seasons, and 2 have zero population (one of those also lacks both seasons). The other 289 villages have no PACS recorded. Missing or undefined ratios are N/A, never imputed zero. The metric measures rupees per projected resident, not a percentage.
Bank of Baroda, Hingoli: 1,175 KCC accounts per user confirmation, replacing the missing value both at branch and bank-summary level. Total reported KCC accounts: 78,993; reporting record count: 69. All other data and filters are unchanged. In the future edit the BOB branch and bank account entries in kcc_data_v13.json together; the KPI derives from branch rows.

## V14.0 — Thematic maps and district-level KCC KPIs
Financial Infrastructure now has four selectable thematic views. All use the same 701 mapped localities and retain the existing spatial filters, village hover, basemap, boundaries and annual agricultural distress overlay. Theme selection is retained when resetting spatial filters. All thematic cards and legends reflect the filtered villages; colours use fixed district-wide class boundaries, not selection-specific quantiles.
- Credit per Head (2025–26): rounded rupees per projected resident, Kharif + Rabi recorded PACS credit, both seasons required. Fixed blue bands 0–1,000; 1,001–3,000; 3,001–5,000; 5,001–10,000; >10,000. Counts across the district: 103, 122, 80, 44 and 23 respectively; 289 no PACS (white), 38 incomplete seasonal data (hatched gray), 2 zero projected population with PACS (slate). No missing value is imputed. Population-weighted mean for the 372 calculable villages is ₹2,373; the benchmark remains district-wide while the below-benchmark count responds to filters. Comparison bars show a weighted mean per taluka among calculable selected villages and coverage counts. This is not credit per farmer, a percentage, or total institutional lending.
- Total Agri-credit (2025–26): complete two-season PACS totals in lakh rupees, 373 covered villages, fixed bands <=15; >15–30; >30–50; >50–90; >90. Missing PACS or incomplete seasonal records have separate styles.
- Projected Population (2026): all 701 values including valid zero, bands 0–500; 501–1,000; 1,001–2,000; 2,001–5,000; >5,000. No new population estimate or source edit.
- Financial Infrastructure: existing facility categories; bank-only filter uses the existing pink highlight with matching single-category legend. CSV export includes calculated per-head amount and status.
KCC upper cards now ignore taluka and village filters. They remain district-wide for selected bank(s) / performance categories, including the district-wide PDCCB portfolio. Taluka/village filters still update all visible markers, legend counts, map count, bank chart and branch table. The scope note makes this distinction explicit. With all banks and categories selected, district KPIs remain ₹142,501 lakh target, ₹62,705.98 lakh achievement, 44.00%, 78,993 accounts and 69/69 reporting records. BOB remains 1,175 accounts. Only the GitHub-ready ZIP is distributed; extract all files at the existing Pages root and commit. No source dataset or private monthly incident data has been added.
