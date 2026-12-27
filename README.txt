DiGi HuB – Stock Balance & Cost Reveal Update (v86)

Replace the existing app files with the files in this folder:
- index.html
- sw.js
- manifest.json
- icon-192.png
- icon-512.png

Features:
- Customer bill entry shows current stock, quantity being billed, and expected remaining stock.
- Supplier purchase entry shows current stock, expected stock after purchase, current/expected stock purchase value, and previous-vs-current purchase unit price comparison.
- Each item in the on-screen customer cart has an Admin-side Cost button. Clicking it reveals the saved purchase unit price and total purchase cost for the billed quantity; clicking again hides it.
- Purchase cost is not added to customer-facing PDF or print bill templates.
- Apps Script backend Code.gs is not changed.

Back up app data before replacing files. After uploading, close the installed PWA fully and reopen it to load the new service-worker cache.
