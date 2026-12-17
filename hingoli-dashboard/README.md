# Hingoli Financial GIS V12
For local village-level distress overlay, run START_DASHBOARD.bat from the extracted parent folder (containing both hingoli-dashboard and local-only), or run `python -m http.server 8000 --bind 127.0.0.1` from that parent and open http://127.0.0.1:8000/hingoli-dashboard/. Do not start the server inside hingoli-dashboard.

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
The overlay defaults OFF. Enable under Agricultural Distress. The public dashboard contains annual taluka aggregates only (76 records). For confidential local village counts, keep the sibling `local-only` folder outside the GitHub upload, run `python -m http.server 8000 --bind 127.0.0.1` from the extracted V11 root, then open `http://localhost:8000/hingoli-dashboard/`. Public deployments and local runs without the sibling data use taluka aggregates at every zoom. Local view switches to village counts at zoom 12 and supports incident-month filtering. Do not publish the local-only directory or original workbook. No names, ages, exact addresses or individual dates are included in the overlay. Three records have unresolved village qualifiers but are included in taluka totals. Source reporting month differs from actual incident month for 35 records; filters use actual incident dates. Latest recorded incident date is 2026-11-29, not a confirmed year-end reporting cutoff. No cause field is present. Existing financial filters do not filter distress counts (taluka selection does). Review existing financial audit files for public disclosure approval independently.

## V12 update
- Added a new Facility Category filter option: `Villages with Banks`
- This shows all villages having one or more bank branches, regardless of PACS or private lender status.

## V12.1
Bank filter uses an explicit stable option value and reads bank_count directly. New script filename avoids stale browser caches. Extract into a fresh folder.

- In the `Villages with Banks` filter, all matched villages are highlighted with a single light pink color for easier reading.

## V12.3
Corrected launch instructions; added a Windows launcher and explicit overlay data/zoom status. Public deployment remains taluka-only. Village zoom threshold remains 12.
