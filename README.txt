DiGi HuB – Complete Update v89

Files included: index.html, sw.js, manifest.json, icon-192.png, icon-512.png.

Fixes and guarantees:
- Fixed malformed script placement that previously interrupted the supplier-print script and could display raw code.
- Customer invoice PDF data is explicitly reduced to item name, sold quantity, selling rate, and line total only. Purchase price, purchase cost, stock quantity, available balance, and expected stock are excluded.
- Customer-only batch print uses only customer-safe columns (item, sold quantity, MRP, sell rate, amount).
- Admin bill-entry screen retains read-only Available Stock, Bill Quantity, and Expected Balance preview.
- Eye button beside the bill Rate reveals the saved purchase unit price in a small hint above the Rate bar; it is not part of customer PDFs/print bills.
- Supplier purchase records and purchase reports remain separate from customer bills.

Before replacing files, download a backup of app data. Replace the five app files, close the installed PWA fully, then reopen it. Code.gs is unchanged.
