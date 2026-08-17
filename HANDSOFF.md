# Handoff — commercialcleaningmendota.com

## What this is

A static 43-page lead-gen microsite for a commercial cleaning business serving Mendota, MN and the south Twin Cities metro. Built per QA.md (Theme A — Direct & Operational). Deployed on Vercel, connected to this GitHub repo for auto-deploy on push to `main`.

## What changed in this session

1. **Removed a stray empty directory** at the repo root (a malformed brace-expansion artifact with zero files, not part of the site).
2. **Wired up lead capture** for all three forms (homepage mini quote form, `/request-a-quote/`, and a new message form on `/contact/`) to the CRM-QM API:
   - `api/lead.js` — Vercel serverless function that proxies form submissions to `https://thequotemasters.com/crm_api/api.php?action=push_lead`. The CRM bearer token stays server-side via the `CRM_API_TOKEN` environment variable — it is never exposed to the browser.
   - `lead-form.js` — shared client-side script. Intercepts any `<form data-lead-form>`, posts JSON to `/api/lead`, shows inline success/error messaging, and captures UTM parameters.
3. **UTM tracking**: `lead-form.js` reads `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content` from the landing URL's query string on first page load, stores them in `sessionStorage` so they survive navigation across pages within the same session, and sends a combined string as `utm_source` in the CRM payload on whichever page/form the visitor eventually submits.
4. **Security headers** added via `vercel.json` (HSTS, CSP, X-Frame-Options, nosniff, referrer policy, permissions policy) per this project's web security rules.
5. **Abuse hardening on `/api/lead`**: a hidden honeypot field (`website`) silently no-ops bot submissions, a best-effort in-memory per-IP rate limit caps each IP to 5 submissions/minute, request body shape is validated before use, and the JSON body size is capped at 10kb — all added after an internal security review flagged the endpoint as fanning out to a metered third-party CRM call with no prior abuse controls.
5. **QA re-scan**: confirmed no `{{...}}` template tokens, no broken internal links, no `href="#"`, no lorem ipsum/TODO content, and consistent phone `(866) 958-8773` / email `ops@thequotemasters.com` across all 43 pages.

## Required before first real deploy

**You must set one environment variable in the Vercel project dashboard** (Project → Settings → Environment Variables), for both Production and Preview:

```
CRM_API_TOKEN = 1684d39ae03b6dda7c3ebd7a53e2752e289e8f5dd898aed045c49573bfd068ab7a8994cfd055b0574a8032dae6aabb8996f23e7842f297352a417097ecc4e7f6
```

This token is **not** committed to the repo (by design — it's a secret). Deploys will still succeed without it, but any form submission will fail with a 500 until it's set, since `api/lead.js` refuses to call the CRM without it.

The `industry` code sent to the CRM is hardcoded to `23` (commercial cleaning, per the sample payload in the API doc). If the CRM team assigns a different code for this specific microsite/vertical, update `INDUSTRY_CODE` in `api/lead.js`.

## Not done / explicitly out of scope this session

- **No automated testing** — user explicitly requested no CRM testing/verification via CLI. The `/api/lead` endpoint has not been exercised against the live CRM. Recommend submitting one real test lead through the live site after the token is set, and confirming it lands in the CRM.
- **No local `git remote` verification beyond `git remote -v`** — repo already pointed at `github.com/damienvernon013-design/commercialcleaningmendota`, connected to Vercel already per user; deploy verification happens on Vercel's side, not via CLI here.
- **Rate limiting is best-effort only** — the in-memory limiter in `api/lead.js` resets on every cold start and is not shared across serverless instances/regions. It blunts casual scripted abuse but is not a hard guarantee. If abuse becomes a real problem in production, upgrade to a shared store (Vercel KV/Upstash Redis) or Vercel's platform-level rate limiting/firewall.

## Architecture notes for future work

- Pure static HTML/CSS site — no build step, no framework, no `node_modules`. The only "backend" is the single Vercel serverless function in `api/`.
- All 43 pages share the same header/nav/footer markup (hand-duplicated, not templated) and the same `/styles.css`. Editing shared chrome (nav links, footer, phone number) means editing it in every page — there is no include/partial system.
- Forms are marked with `data-lead-form` and rely on `lead-form.js` for behavior; the `<form>` tags no longer use `action`/`method` since submission is JS-driven (fetch to `/api/lead`), with graceful inline error messaging if the CRM call fails (points the user to call the office phone instead).
