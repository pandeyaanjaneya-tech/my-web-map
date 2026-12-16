# Hingoli Financial GIS V8
Run `python -m http.server 8000` inside this folder and open http://localhost:8000.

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
