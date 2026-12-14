import { $, api, esc, mountShell, percent, requireSession } from './core.js';

const user = requireSession();
if (user) {
  await mountShell(user);
  const { totals, rows } = await api('stats');

  $('#page').innerHTML = `
    <h2 class="page-title">Voter Statistics</h2>
    <div class="stat-grid">
      <div class="stat"><b>${totals.registered}</b><span>Total registered voters</span></div>
      <div class="stat"><b>${totals.voted}</b><span>Votes cast so far</span></div>
      <div class="stat"><b>${totals.registered - totals.voted}</b><span>Yet to vote</span></div>
      <div class="stat"><b>${percent(totals.voted, totals.registered)}%</b><span>Overall turnout</span></div>
    </div>
    <section class="card"><h3>Turnout by constituency</h3>
      ${rows.map((r) => `
        <div><b>${esc(r.constituency)}</b>
          <span style="float:right">${r.voted} of ${r.registered} voted (${percent(r.voted, r.registered)}%)</span>
          <div class="bar"><div style="width:${percent(r.voted, r.registered)}%"></div></div></div>`).join('')}
      <p class="hint">Only counts are shown. No one can see who voted for whom.</p></section>`;
}
