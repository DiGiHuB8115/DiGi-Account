DiGi HuB corrected complete package

The previous package accidentally inserted the stock-display script at the first literal
</body> text inside an existing JavaScript template string. That caused JavaScript source
to appear as visible text in the app. This package fixes that by appending the stock display
script after the final existing script block.

Included:
- index.html (corrected; Multi-Item Bill shows available stock and bill quantity)
- Code.gs (Apps Script included; no backend change required for this UI display)
- sw.js (cache version bumped)
- manifest.json
- icon-192.png
- icon-512.png

Code.gs is included for completeness. Since the stock count display uses the `stocks` data
already supplied by doGet(), no Apps Script deployment change is required for this UI feature.
Keep your Apps Script Web App URL unchanged.
