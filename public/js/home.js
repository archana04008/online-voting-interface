import { $, api, esc, loadConfig, mountShell, session } from './core.js';

const user = session.user();
await mountShell(user);
const [config, summary] = await Promise.all([loadConfig(), api('public/summary')]);

const entryButtons = user
  ? `<a class="btn primary" href="${user.role === 'admin' ? 'admin.html' : 'dashboard.html'}">Go to my dashboard</a>`
  : '<a class="btn primary" href="login.html">Voter Login</a><a class="btn" href="register.html">New Voter Registration</a>';

$('#page').innerHTML = `
  <section class="card hero">
    <h2>Welcome to the ${esc(config.title)} Voting Portal</h2>
    <p class="muted">Register once, read your candidates' profiles, and cast one secret vote from anywhere.</p>
    <div class="actions">${entryButtons}</div>
  </section>
  <section class="stat-grid">
    <div class="stat"><b>${summary.registered}</b><span>Registered voters</span></div>
    <div class="stat"><b>${summary.constituencies}</b><span>Constituencies</span></div>
    <div class="stat"><b>${summary.open ? 'OPEN' : 'CLOSED'}</b><span>Polling status</span></div>
  </section>
  <div class="grid">
    <section class="card"><h3>How voting works</h3><ol class="steps">${config.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></section>
    <section class="card"><h3>Election rules</h3><ul class="steps">${config.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></section>
  </div>`;
