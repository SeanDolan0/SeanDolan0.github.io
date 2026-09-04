# GitHub Pages Homepage — Design

Date: 2026-09-04

## Purpose

Replace the "Insta Photo Border" app currently served at `https://seandolan0.github.io/` with a landing page for **Sean Dolan's** GitHub projects. The page renders a terminal-styled project index: every public repo is listed, the three live PAGES apps link to their deployed sites, and everything else links to its GitHub repository.

## Decisions

- **Delete** the old root app (Insta Photo Border). It is superseded by `instaPhotoGenV2`. `package.json` + `package-lock.json` (exifreader dependency) are removed with it.
- **Runtime GitHub API fetch** (Approach B): `script.js` calls the public repos endpoint and renders the list, so new repos appear automatically. A hardcoded map identifies the 3 live-app URLs (the API exposes no reliable "Pages enabled" flag for these repos — `homepage` is null on all of them).
- **All public repos shown**, forks excluded (`SynnlabWeb` is the only fork and is dropped).
- **Terminal / dev aesthetic**: dark window with title bar, monospace, green/amber accents, blinking block cursor, row-hover inversion.
- **Goes stale-safe**: a `<noscript>` fallback and an error-state list guarantee the page is never a blank terminal.

## Files

Repo: `SeanDolan0/SeanDolan0.github.io`, branch `homepage`.

| Path | Action |
|------|--------|
| `index.html` | Rewrite — terminal shell, live-app map, `<noscript>` fallback |
| `style.css` | Rewrite — terminal visual style |
| `script.js` | Rewrite — fetch, filter, cache, render |
| `_config.yml` | Update — set `exclude: [docs]`, refresh title |
| `README.md` | Update — describe the homepage |
| `package.json`, `package-lock.json` | Delete |
| `docs/superpowers/specs/2026-09-04-github-pages-homepage-design.md` | This document (excluded from the published site) |

## Data flow

1. `fetch('https://api.github.com/users/SeanDolan0/repos?per_page=100&sort=updated')` on load (works unauthenticated for public repos).
2. Filter: drop `SeanDolan0.github.io`, drop `fork: true`.
3. Link per repo:
   - Live map `{ instaPhotoGenV2: 'https://seandolan0.github.io/instaPhotoGenV2/', uno-golf-scorer: 'https://seandolan0.github.io/uno-golf-scorer/', InstaPhotoGen: 'https://seandolan0.github.io/InstaPhotoGen/' }` → Pages URL
   - Else `https://github.com/SeanDolan0/<name>`
4. Cache the raw response in `localStorage` for 24h (`lastUpdated` timestamp) to respect the 60 req/hr/IP unauthenticated limit.
5. Render rows in the API's returned order (`sort=updated`, newest push/update first), no client-side re-sorting.
6. Render rows: `name  [LIVE]  ●lang  — description` (missing description → `— no description`).

## UI

- **Window**: rounded frame, title bar `seandolan0@github: ~`, three traffic-light dots, dark near-black panel.
- **Header**: `$ whoami` → `seandolan0`; one-line intro.
- **Project rows**: each an `<a>` styled as a terminal line; hover inverts (selection look). `[LIVE]` tag in amber.
- **Footer**: `$ ls -la projects` then blinking block cursor; a line linking to `github.com/SeanDolan0`.
- **Loading**: `> fetching projects…`. **Error**: `> error: couldn't reach api.github.com` plus a link to the profile and the 3 live apps from the map. **No JS**: `<noscript>` plain link list.

## Error handling

- Fetch failure (offline, rate limit, outage) → error line + profile link + the 3 live-app links (never blank).
- Malformed/partial API response → guard against empty arrays and missing fields with defaults.

## Verification

The risky logic is the client-side pipeline (fetch → filter → link → render). Verify in a real browser against a local server:

1. Serve the folder locally (`npx serve` or equivalent).
2. Open with the browser tool; assert ≥ 10 project rows render and exactly 3 `[LIVE]` tags.
3. Screenshot for the terminal look; check console for errors.
4. Confirm the old app URL paths (`/index.html` root) are no longer shipped.

No unit-test scaffolding — a browser smoke check covers the only non-trivial path.

## Out of scope

- Custom domain, analytics, light/dark toggle, project search/filter, chat/contact form.