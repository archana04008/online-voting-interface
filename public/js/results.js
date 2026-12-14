import { $, api, downloadCsv, esc, mountShell, percent, requireSession } from './core.js';

const user = requireSession();
if (user) { await mountShell(user); await showResults(); }

async function showResults() {
  let data;
  try {
    data = await api('results');
  } catch (err) {
    $('#page').innerHTML = `<h2 class="page-title">Results</h2><div class="banner bad">🔒 ${esc(err.message)}</div>`;
    return;
  }

  const blocks = data.blocks.map((block) => {
    const ranked = [...block.candidates].sort((a, b) => b.votes - a.votes);
    const total = ranked.reduce((sum, c) => sum + c.votes, 0) + block.nota;
    const verdict = !ranked[0] || !ranked[0].votes ? 'No votes cast yet'
      : ranked[1] && ranked[1].votes === ranked[0].votes ? 'Tie: no clear winner'
      : `🏆 Winner: ${ranked[0].name} (${ranked[0].party})`;
    const bar = (label, votes, extra = '') => `
      <div><span>${label}</span><span style="float:right">${votes} votes (${percent(votes, total)}%)</span>
      <div class="bar ${extra}"><div style="width:${percent(votes, total)}%"></div></div></div>`;

    return `<section class="card">
      <h3>${esc(block.constituency)}</h3>
      <div class="stat-grid">
        <div class="stat"><b>${block.registered}</b><span>Registered</span></div>
        <div class="stat"><b>${block.voted}</b><span>Voted</span></div>
        <div class="stat"><b>${percent(block.voted, block.registered)}%</b><span>Turnout</span></div></div>
      <div class="winner">${esc(verdict)}</div>
      ${ranked.map((c) => bar(`<b>${esc(c.symbol)} ${esc(c.name)}</b> <small>${esc(c.party)}</small>`, c.votes)).join('')}
      ${bar('<b>✖ NOTA</b>', block.nota, 'nota')}</section>`;
  }).join('');

  $('#page').innerHTML = `
    <div class="split"><h2 class="page-title" style="flex:1">Election Results</h2>
      <button class="btn no-print" id="csvButton">⬇ Download CSV</button></div>
    <div class="stack">${blocks}</div>`;

  $('#csvButton').onclick = () => {
    const rows = [['Constituency', 'Candidate', 'Party', 'Votes']];
    data.blocks.forEach((b) => {
      b.candidates.forEach((c) => rows.push([b.constituency, c.name, c.party, c.votes]));
      rows.push([b.constituency, 'NOTA', '-', b.nota]);
    });
    downloadCsv('election-results.csv', rows);
  };
}
