import { $, esc, loadConfig, mountShell, session } from './core.js';

await mountShell(session.user());
const config = await loadConfig();

$('#page').innerHTML = `
  <h2 class="page-title">Help and Guidance</h2>
  <div class="stack">
    <section class="card"><h3>How to vote</h3><ol class="steps">${config.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></section>
    <section class="card"><h3>Frequently asked questions</h3>
      ${config.faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</section>
    <section class="card"><h3>Need more help?</h3><p>${esc(config.helpline)}</p>
      <p class="hint">This is a demonstration portal. For real elections, always use the official Election Commission channels.</p></section>
  </div>`;
