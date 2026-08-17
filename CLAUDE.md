# commercialcleaningmendota.com

Static lead-gen microsite (43 pages) for a commercial cleaning business serving Mendota, MN and the south Twin Cities metro. No build step — plain HTML/CSS plus one Vercel serverless function.

## Structure

- Every page is hand-authored `index.html` under its own directory (e.g. `services/floor-care/index.html`) — no templating system, no includes. Shared header/nav/footer markup is duplicated per page.
- `styles.css` — single global stylesheet, CSS custom properties for theme tokens (`--primary`, `--accent`, etc).
- `api/lead.js` — Vercel serverless function (Node). Proxies form submissions to the CRM-QM `push_lead` endpoint. Holds the CRM bearer token server-side via `process.env.CRM_API_TOKEN` — never expose this token in client-side code.
- `lead-form.js` — shared client script loaded on every page with a form. Looks for `<form data-lead-form>`, submits via `fetch('/api/lead')`, handles UTM capture/persistence and inline success/error UI.
- `vercel.json` — security headers only (no rewrites/redirects).

## Editing conventions

- Phone is always `(866) 958-8773` (`tel:8669588773`), email is always `ops@thequotemasters.com`. Keep both consistent across every page — this is enforced by QA.md's original build spec.
- No street address anywhere (mobile service business, deliberate SEO/privacy choice — see QA.md).
- No testimonials, star ratings, or Review/AggregateRating schema — explicitly excluded by build spec.
- New pages should copy an existing sibling page's structure (header/nav/footer block) rather than being built from scratch, to keep markup consistent.
- Any new form must use `<form data-lead-form>` (no `action`/`method` needed — JS handles submission) with `name` attributes matching what `api/lead.js` expects: `name`, `company`, `facility`, `sqft`, `frequency`, `city`, `phone`, `email`, `notes`.

## Deployment

- Deployed on Vercel, connected directly to this GitHub repo (`damienvernon013-design/commercialcleaningmendota`) for auto-deploy on push to `main`.
- Required Vercel env var: `CRM_API_TOKEN` (see HANDSOFF.md for the value and where to set it). Without it, `/api/lead` returns 500.
- No CI, no test suite by explicit user instruction — verification happens by checking the live Vercel deploy, not via local CLI test commands.

## CRM integration

- CRM API doc: see repo root context / `CRM-QM API Documentation.pdf` if present locally (not committed — contains a live bearer token, keep out of git).
- `industry` code is hardcoded to `23` in `api/lead.js`. Change there if the CRM team reassigns the vertical code.
- The CRM's `questions`/`appointments` array fields are not used by this site (no structured questionnaire or scheduling UI) — sent as empty arrays.
