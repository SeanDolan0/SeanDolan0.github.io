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