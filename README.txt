DiGi HuB complete package

Files:
- index.html: app with live stock quantity display added to Multi-Item Bill
- Code.gs: Apps Script supplied by the user, included unchanged
- manifest.json, icon-192.png, icon-512.png, sw.js

Apps Script note:
The requested stock display is a front-end display of the stock quantity already returned by doGet().
No Apps Script backend change is required for this display, so Code.gs is included unchanged.
Do not replace the deployed Apps Script project unless you intend to update it. If you do paste Code.gs,
save and deploy a new version of the existing Web App deployment, keeping the same URL where possible.

Important:
The supplied Code.gs contains a hard-coded admin password. Keep it private and consider changing it
in Apps Script and the matching app configuration if the password has been shared publicly.
