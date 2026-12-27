DiGi HuB – Stock Balance & Cost Reveal Update (v87)

Included:
- Customer bill quantity preview: current stock, quantity being billed, and expected remaining stock.
- Supplier purchase preview: current stock, added quantity, expected stock, current/expected purchase value, and previous-vs-current unit purchase price.
- Customer cart Cost button reveals the saved purchase unit price and total purchase cost for that cart quantity.
- Customer-facing PDF/print templates remain unchanged and do not show purchase cost.
- Existing localStorage stock data key and Apps Script backend are retained.
- The stock array is exposed to the preview helper so live previews can read the same existing stock records.

Installation:
1. Download a local backup from the app before replacing files.
2. Replace index.html, sw.js, manifest.json, icon-192.png, and icon-512.png.
3. Close the installed PWA fully and reopen it to activate the new cache.
4. Test with one existing stock item before using for live billing.
