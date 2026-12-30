# FORMSPACE 3D

## Architecture
- Static site, ES modules, no build step.
- `js/furniture.js`: 3D furniture models. `js/scene.js`: viewer and room scenes. `js/main.js`: page behaviour.
- `studio.html`: `js/studio.js` (UI), `js/layout.js` (room rules), `js/room-builder.js` (3D walls, doors, windows), `js/controls.js` (camera).
- Furniture: `js/furniture.js` (models), `js/editor.js` (state and panel), `js/object-layer.js` (3D objects).
- `js/materials.js`, `js/lighting.js`, `js/templates.js`, `js/project-manager.js`.
- `js/budget-calculator.js`, `js/budget-panel.js`, `js/export.js`, `js/dashboard.js`, `js/plans.js`, `js/dom.js`.
- Set your business email in `contact.html`.
- Project storage will sit behind one module so LocalStorage can be swapped for Supabase.

## Run
Open this folder in VS Code, open `main.py` and press the Run button (needs Python and the VS Code Python extension). Internet is needed.

## Deploy
Netlify: open https://app.netlify.com/drop and drag the FORMSPACE folder onto the page.
GitHub Pages: upload the folder contents to a repository, then Settings > Pages > Deploy from a branch.
Projects saved on your computer do not move to the live site; browser storage is separate for each address.

## Check before showing clients
1. Homepage: 3D room appears; Cafe, Salon and Office tabs switch.
2. Studio: load Modern Cafe; drag, rotate and delete an item.
3. Change floor material and light tone.
4. Save, reload, reopen from the dashboard.
5. Download the PDF and check the screenshot and totals.
6. Repeat 1 and 2 on a phone.
7. Set your email in `contact.html` and review budget rates in `js/budget-calculator.js`.

## Limitations
- No accounts, payments, cloud sync or team collaboration; plan limits are not enforced.
- Data stays in one browser. Clearing browser data deletes projects.
- Overlap warnings use rectangular bounds. Door swing is not checked.
- Budget rates are illustrative. PDF fonts support Latin text only.
- Needs internet for CDN libraries.

## Licences
Three.js (MIT), jsPDF (MIT), GSAP (GreenSock standard no-charge licence), Cormorant Garamond and Manrope (SIL OFL). All 3D models are code-generated.
