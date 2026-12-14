/* Shared helpers used by every page: DOM, formatting, session, API, XML config, page shell, dialogs. */

// ---- DOM and formatting ----
export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
export const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
export const longDate = (value) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
export const dateTime = (value) => new Date(value).toLocaleString('en-IN');

export function downloadCsv(fileName, rows) {
  const text = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  link.download = fileName;
  link.click();
}

// ---- Session (kept in the browser's localStorage) ----
export const session = {
  token: () => localStorage.getItem('vote_token'),
  user: () => JSON.parse(localStorage.getItem('vote_user') || 'null'),
  save(token, user) { localStorage.setItem('vote_token', token); localStorage.setItem('vote_user', JSON.stringify(user)); },
  rename(name) { const user = this.user(); user.name = name; localStorage.setItem('vote_user', JSON.stringify(user)); },
  clear() { localStorage.removeItem('vote_token'); localStorage.removeItem('vote_user'); }
};

// Redirects to the login page unless a (matching) user is signed in.
export function requireSession(role) {
  const user = session.user();
  if (!user || !session.token()) { location.replace('login.html'); return null; }
  if (role && user.role !== role) { location.replace('dashboard.html'); return null; }
  return user;
}

// ---- API ----
export async function api(path, { method = 'GET', body } = {}) {
  const response = await fetch('/api/' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(session.token() && { Authorization: 'Bearer ' + session.token() }) },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && session.token()) {
    session.clear();
    location.href = 'login.html?expired=1';
    throw new Error('Your session has expired');
  }
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// ---- Toast and error-safe handlers ----
export function toast(message, isError = false) {
  let box = $('#toast');
  if (!box) { box = document.createElement('div'); box.id = 'toast'; document.body.append(box); }
  box.textContent = message;
  box.className = 'show' + (isError ? ' error' : '');
  setTimeout(() => (box.className = ''), 3000);
}
export const attempt = (handler) => async (...args) => {
  try { await handler(...args); } catch (err) { toast(err.message, true); }
};

// ---- Dialogs ----
export function closeModal() { $('#overlay')?.remove(); }
export function openModal(html) {
  closeModal();
  const overlay = document.createElement('div');
  overlay.id = 'overlay';
  overlay.innerHTML = `<div class="dialog" role="dialog" aria-modal="true">${html}</div>`;
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
  document.body.append(overlay);
  return overlay.firstElementChild;
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

// ---- Password show/hide buttons ----
export function bindPasswordToggles(root = document) {
  $$('.eye', root).forEach((button) =>
    button.addEventListener('click', () => {
      const input = button.previousElementSibling;
      const hidden = input.type === 'password';
      input.type = hidden ? 'text' : 'password';
      button.textContent = hidden ? '🙈' : '👁';
    })
  );
}

// ---- Election settings from config.xml ----
let configCache;
export async function loadConfig() {
  if (configCache) return configCache;
  const xml = new DOMParser().parseFromString(await (await fetch('config.xml')).text(), 'text/xml');
  const texts = (selector) => [...xml.querySelectorAll(selector)].map((node) => node.textContent.trim());
  configCache = {
    title: xml.querySelector('title').textContent,
    subtitle: xml.querySelector('subtitle').textContent,
    helpline: xml.querySelector('helpline').textContent,
    constituencies: texts('constituency'),
    notices: texts('notice'),
    rules: texts('rule'),
    steps: texts('step'),
    faqs: [...xml.querySelectorAll('item')].map((item) => ({ q: item.querySelector('q').textContent, a: item.querySelector('a').textContent }))
  };
  return configCache;
}

// ---- Page shell: masthead, navigation, notice ticker, footer ----
const MENUS = {
  guest: [['index.html', 'Home'], ['login.html', 'Login'], ['register.html', 'Register'], ['help.html', 'Help']],
  voter: [['dashboard.html', 'Dashboard'], ['ballot.html', 'Ballot'], ['results.html', 'Results'], ['stats.html', 'Statistics'], ['profile.html', 'My Profile'], ['help.html', 'Help']],
  admin: [['admin.html', 'Control Room'], ['results.html', 'Results'], ['stats.html', 'Statistics'], ['profile.html', 'My Profile'], ['help.html', 'Help']]
};

function applyTextSize(change) {
  let size = Number(localStorage.getItem('vote_text_size')) || 100;
  if (change !== undefined) size = change === 0 ? 100 : Math.min(140, Math.max(80, size + change));
  localStorage.setItem('vote_text_size', size);
  document.documentElement.style.fontSize = size + '%';
}

export async function mountShell(user) {
  const config = await loadConfig();
  const current = location.pathname.split('/').pop() || 'index.html';
  const menu = MENUS[user ? (user.role === 'admin' ? 'admin' : 'voter') : 'guest'];
  const notices = config.notices.map((text) => `<span>📢 ${esc(text)}</span>`).join('');

  applyTextSize();
  document.title = `${config.title} · Online Voting`;
  $('#top').innerHTML = `
    <header class="masthead">
      <div class="brand"><span class="crest" aria-hidden="true">🗳️</span>
        <div><h1>${esc(config.title)}</h1><p>${esc(config.subtitle)}</p></div></div>
      <div class="tools">
        <div class="sizer" role="group" aria-label="Text size">
          <button data-size="-10" title="Smaller text">A−</button><button data-size="0" title="Normal text">A</button><button data-size="10" title="Larger text">A+</button>
        </div>
        ${user ? `<span class="chip">👤 ${esc(user.name)}</span><button class="btn ghost" id="logoutButton">Logout</button>` : ''}
      </div>
    </header>
    <nav class="navbar" aria-label="Main">
      ${menu.map(([href, label]) => `<a href="${href}" class="${href === current ? 'active' : ''}">${label}</a>`).join('')}
      <span class="badge" id="pollBadge">Polling: …</span>
    </nav>
    <div class="ticker" aria-label="Notices"><div class="ticker-track">${notices}${notices}</div></div>`;
  $('#bottom').innerHTML = `
    <footer class="site-footer"><p>${esc(config.helpline)} · Demonstration portal for learning purposes</p>
    <p>© Online Voting Portal · Secure · Transparent · One Voter, One Vote</p></footer>`;

  $$('[data-size]').forEach((b) => b.addEventListener('click', () => applyTextSize(Number(b.dataset.size))));
  $('#logoutButton')?.addEventListener('click', () => { session.clear(); location.href = 'login.html'; });
  api('public/summary')
    .then(({ open }) => { const badge = $('#pollBadge'); badge.textContent = open ? 'Polling: OPEN' : 'Polling: CLOSED'; badge.className = 'badge ' + (open ? 'open' : 'closed'); })
    .catch(() => {});
}
