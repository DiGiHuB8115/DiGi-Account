DiGi HuB – Complete Update v95

Files included: index.html, sw.js, manifest.json, icon-192.png, icon-512.png.

Fixes included in v95:
1. Fixed Premature "No Barcode" Popup When Selecting Suggested Item:
   - Previously, tapping/clicking a suggested stock item after typing 2–3 letters triggered the input's `blur` event before the selection finished, causing a false "barcode not found" confirm dialog for those 3 letters.
   - Suggestion items now select instantly on touch/pointer/mouse down, populating the full item name, barcode, MRP, purchase price, sell price, and green Stock badge in one tap without any false popup.
   - The barcode prompt now waits safely and checks existing stock before ever asking.
2. All v90–v94 Fixes Included:
   - Instant single-green Stock Qty badge, 3D Trash Bin & Close X icons, empty MRP/Purchase/Sell fields (no default 0), duplicate/overwrite protection, desktop autocomplete, 30-min auto-backup, and Two-Way Sync.
   - Code.gs (Apps Script) unchanged.
