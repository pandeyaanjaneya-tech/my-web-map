# Hingoli Financial GIS V12.6
## Run locally
From the extracted parent folder (containing both hingoli-dashboard and local-only), run `python -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/hingoli-dashboard/. The bind option restricts access to your own computer because the local-only folder contains sensitive aggregates.

## Version 8 focus
- Government-style portal header and footer layout
- Updated map symbology using the user-provided 8-category color scheme
- Existing integrated datasets and dashboard behavior retained from V7 unless noted otherwise

## Included data and logic
- 701 village polygons
- 413 PACS Excel rows integrated into the master dataset
- 112 bank branches mapped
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
