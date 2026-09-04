# GitHub Pages Homepage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the old "Insta Photo Border" app at `https://seandolan0.github.io/` with a terminal-styled landing page listing all of SeanDolan0's public repos (forks removed), the three Pages apps linked to their live sites and the rest to their GitHub repos.

**Architecture:** A static three-file site. `index.html` + `style.css` provide a terminal-window shell; `script.js` fetches the public repos from the GitHub API, filters out forks and the `SeanDolan0.github.io` repo itself, caches the response in `localStorage` for 24 hours, and renders each repo as a link row. A hardcoded `LIVE` map marks the three Pages-deployed apps.

**Tech Stack:** Plain HTML / CSS / vanilla JS. No build step, no dependencies. GitHub REST API (`api.github.com`), unauthenticated. Verification via a locally-served browser smoke test.

## Global Constraints

- Repo: `SeanDolan0/SeanDolan0.github.io`, work on branch `homepage` (already checked out).
- `LIVE` map must stay exactly: `instaPhotoGenV2`, `uno-golf-scorer`, `InstaPhotoGen` → their `https://seandolan0.github.io/<name>/` URLs.
- Rendered list excludes `SeanDolan0.github.io` itself and `fork: true` repos.
- Render in API return order (`sort=updated`, newest update first) — no client-side re-sorting.
- `localStorage` cache TTL: 24 hours.
- `_config.yml` must set `exclude: [docs]` so the design spec is not published to the live site.
- No unit-test scaffolding — the browser smoke test in each task is the verification.
- Terminal aesthetic: dark background, monospace font stack, green prompt / amber `[LIVE]`, blinking block cursor, row-hover inversion.
- XSS: repo names and descriptions come from the API and are escaped before `innerHTML`.

---

### Task 1: Terminal shell (index.html + style.css)

**Files:**
- Create: `index.html`
- Create: `style.css`

**Interfaces:**
- Produces: an element `<div id="projects">` that Task 2's `script.js` fills; a classname set (`.row`, `.live`, `.lang`, `.langdot`, `.desc`, `.err`, `.out`, `.ps1`) that Task 2's renderer relies on.

- [ ] **Step 1: Write `index.html`**

Note: the `<script src="script.js"></script>` tag is added in Task 2, so this first commit doesn't 404 on a missing file.

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>seandolan0 — projects</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main class="term">
    <div class="titlebar">
      <span class="dot red"></span>
      <span class="dot yell"></span>
      <span class="dot grn"></span>
      <span class="hint">seandolan0@github: ~</span>
    </div>
    <div class="screen">
      <p><span class="ps1">$</span> whoami</p>
      <p class="out">seandolan0 — things I've built</p>
      <p><span class="ps1">$</span> ls -la ~/projects</p>
      <div id="projects">
        <p class="out dim">> fetching projects…</p>
        <noscript>
          <p class="out dim">&gt; JavaScript is off — open my
            <a href="https://github.com/SeanDolan0">GitHub profile</a> instead.</p>
        </noscript>
      </div>
      <p class="out"><span class="cursor">▊</span></p>
    </div>
  </main>
</body>
</html>
```

- [ ] **Step 2: Write `style.css`**

```css
:root {
  --bg: #0d1117;
  --panel: #161b22;
  --bar: #21262d;
  --border: #30363d;
  --fg: #e6edf3;
  --dim: #8b949e;
  --green: #3fb950;
  --amber: #d29922;
}
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: var(--bg);
  color: var(--fg);
  font: 14px/1.65 "Cascadia Code", Consolas, "JetBrains Mono", "Courier New", monospace;
  display: grid;
  place-items: center;
  min-height: 100vh;
  padding: 2rem 1rem;
}
.term {
  width: min(860px, 100%);
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0, 0, 0, .5);
}
.titlebar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: .65rem 1rem;
  background: var(--bar);
  border-bottom: 1px solid var(--border);
}
.dot { width: 12px; height: 12px; border-radius: 50%; }
.red { background: #ff5f56; }
.yell { background: #ffbd2e; }
.grn { background: #27c93f; }
.hint { margin-left: .5rem; color: var(--dim); }
.screen { padding: 1.5rem 1.75rem 2rem; }
.ps1 { color: var(--green); font-weight: 700; }
.out { margin: .5rem 0; }
.dim { color: var(--dim); }
.err { color: #f85149; margin: .5rem 0; }
.rows { display: flex; flex-direction: column; gap: .2rem; margin: .9rem 0; }
.row {
  color: var(--fg);
  text-decoration: none;
  padding: .35rem .6rem;
  border-left: 2px solid transparent;
  border-radius: 4px;
}
.row:hover { background: var(--green); color: #0d1117; }
.row:hover .desc,
.row:hover .lang { color: #0d1117; }
.name { font-weight: 600; }
.live { color: var(--amber); font-weight: 600; }
.lang { color: var(--dim); }
.langdot {
  display: inline-block;
  width: .55em;
  height: .55em;
  border-radius: 50%;
  margin-right: .3em;
  vertical-align: middle;
}
.desc { color: var(--dim); }
.cursor { display: inline-block; color: var(--green); animation: blink 1s steps(1) infinite; }
@keyframes blink { 50% { opacity: 0; } }
a { color: var(--green); }
```

- [ ] **Step 3: Serve + verify the shell renders**

Run a local server from the repo root in the background:
`python -m http.server 8000` (on Windows, `py -m http.server 8000` if `python` isn't on PATH; `npx serve -l 8000` works too).

Open `http://localhost:8000/` in the browser tool and assert:
- `.term` and `.titlebar` are visible; title bar shows `seandolan0@github: ~`
- `#projects` contains the loading line `> fetching projects…`
- No error/exception messages in the console
- Take a screenshot — it should already look like a terminal window (dark panel, traffic-light dots, green `$` prompts, blinking cursor). Fix any obvious visual breaks before committing.

Expected: the shell renders; `#projects` still shows the static loading text (no `script.js` yet).

- [ ] **Step 4: Commit**

```bash
git add index.html style.css
git commit -m "feat: terminal shell for the projects homepage"
```

---

### Task 2: Fetch → filter → cache → render (script.js)

**Files:**
- Create: `script.js`
- Modify: `index.html` — add `<script src="script.js"></script>` before `</body>`

**Interfaces:**
- Consumes: `#projects` div, classnames from Task 1 (`.row`, `.live`, `.lang`, `.langdot`, `.desc`, `.err`).
- Produces: the rendered project-list DOM; a `localStorage` key `seandolan0-repos` holding `{ at, repos }`.

- [ ] **Step 1: Write `script.js`**

```js
const API = 'https://api.github.com/users/SeanDolan0/repos?per_page=100&sort=updated';
const PROFILE = 'https://github.com/SeanDolan0';
// Repos deployed to GitHub Pages — the API exposes no reliable flag for this (homepage is null).
const LIVE = {
  instaPhotoGenV2: 'https://seandolan0.github.io/instaPhotoGenV2/',
  'uno-golf-scorer': 'https://seandolan0.github.io/uno-golf-scorer/',
  InstaPhotoGen: 'https://seandolan0.github.io/InstaPhotoGen/'
};
const LANGS = {
  TypeScript: '#3178c6', JavaScript: '#f1e05a', HTML: '#e34c26',
  'Objective-C': '#438eff', Python: '#3572a5', Swift: '#f05138',
  C: '#555555', 'C++': '#f34b7d'
};
const CACHE = 'seandolan0-repos';
const TTL = 24 * 60 * 60 * 1000; // ponytail: 60 req/hr unauthenticated, cache a day
const list = document.getElementById('projects');

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

const linkFor = (repo) => LIVE[repo.name] || `${PROFILE}/${repo.name}`;

function render(repos) {
  list.innerHTML = repos.map((r) => {
    const live = LIVE[r.name] ? '<span class="live">[LIVE]</span> ' : '';
    const lang = r.language
      ? `<span class="lang"><span class="langdot" style="background:${LANGS[r.language] || '#8b949e'}"></span>${esc(r.language)}</span>`
      : '';
    const desc = r.description ? esc(r.description) : 'no description';
    return `<a class="row" href="${linkFor(r)}">` +
      `<span class="name">${esc(r.name)}</span> ${live}${lang}` +
      ` <span class="desc">— ${desc}</span></a>`;
  }).join('');
}

function showError() {
  const lives = Object.values(LIVE).map(
    (u) => `<a class="row" href="${u}">${u}</a>`
  ).join('');
  list.innerHTML =
    `<p class="err">> error: couldn't reach api.github.com</p>` +
    `<p class="out"><a href="${PROFILE}">> view profile</a></p>${lives}`;
}

function fromCache() {
  try {
    const raw = localStorage.getItem(CACHE);
    if (!raw) return null;
    const { at, repos } = JSON.parse(raw);
    if (Date.now() - at > TTL || !Array.isArray(repos)) return null;
    return repos;
  } catch { return null; }
}

async function main() {
  let repos = fromCache();
  if (!repos) {
    try {
      const res = await fetch(API);
      if (!res.ok) throw new Error(res.status);
      repos = await res.json();
      try { localStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), repos })); } catch {}
    } catch {
      showError();
      return;
    }
  }
  render(repos.filter((r) => r.name !== 'SeanDolan0.github.io' && !r.fork));
}

main();
```

- [ ] **Step 2: Add the script tag to `index.html`**

In `index.html`, replace the final two lines:

```html
  </main>
</body>
```

with:

```html
  </main>
  <script src="script.js"></script>
</body>
```

- [ ] **Step 3: Serve + verify the full pipeline**

Re-serve/refresh `http://localhost:8000/` and assert via the browser tool:

```js
document.querySelectorAll('#projects .row').length         // >= 10
document.querySelectorAll('#projects .live').length        // === 3
localStorage.getItem('seandolan0-repos') !== null          // true (cache written)
Array.from(document.querySelectorAll('#projects .row')).slice(0, 3).map(a => a.href)  // first rows are anchor links
```

Plus:
- No error/exception console messages (check `list_console_messages` / console panel)
- Take a screenshot — rows render as terminal lines; the three live apps show amber `[LIVE]`; hovering a row inverts it

Expected: all four assertions pass on a live connection.

- [ ] **Step 4: Commit**

```bash
git add script.js index.html
git commit -m "feat: render project list from the GitHub API, with localStorage cache"
```

---

### Task 3: Repo sweep — config, README, delete old app files

**Files:**
- Modify: `_config.yml` — new `exclude: [docs]`, refreshed title
- Modify: `README.md` — describe the homepage
- Delete: `package.json`, `package-lock.json` (old app's exifreader dependency)

**Interfaces:**
- Consumes: everything from Tasks 1–2.
- Produces: a clean repo where the root serves the homepage and the design spec stays out of the published site.

- [ ] **Step 1: Rewrite `_config.yml`**

```yaml
title: Sean Dolan — projects
exclude:
  - docs
```

- [ ] **Step 2: Rewrite `README.md`**

```markdown
# SeanDolan0.github.io

Terminal-styled homepage for Sean Dolan's GitHub projects.

- Live at https://seandolan0.github.io/
- The project list is fetched from the GitHub API and cached in localStorage for 24h.
- To add a Pages-deployed app to the `[LIVE]` group, add it to the `LIVE` map in `script.js`.
```

- [ ] **Step 3: Delete the old app's npm files**

```bash
git rm package.json package-lock.json
```

- [ ] **Step 4: Verify**

- `git status` shows `package.json` and `package-lock.json` deleted, `_config.yml` and `README.md` modified.
- Re-serve/refresh `http://localhost:8000/` — the page still renders the project list (Task 2 assertions still hold).
- `_config.yml` contains `exclude` with `docs`, so `docs/superpowers/specs/…-design.md` will not be published to the live Pages site.

- [ ] **Step 5: Commit**

```bash
git add _config.yml README.md
git commit -m "chore: repurpose repo for the homepage; drop old app npm files"
```

---

## Final gate

- Cross-check the live `https://api.github.com/users/SeanDolan0/repos` payload against the rendered rows: every public non-fork repo (12) appears, none missing.
- The three `[LIVE]` hrefs equal exactly the `LIVE` map URLs.
- `git log --oneline` shows four focused commits: the design spec (already committed) plus Tasks 1–3.
- Publish path: push `homepage` when the user is ready; the deployed site then serves the homepage at `seandolan0.github.io`.