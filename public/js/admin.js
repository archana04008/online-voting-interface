import { $, $$, api, attempt, downloadCsv, esc, loadConfig, mountShell, percent, requireSession, toast } from './core.js';

const user = requireSession('admin');
if (user) { await mountShell(user); await showControlRoom(); }

async function showControlRoom() {
  const [stats, ballot, roll, config] = await Promise.all([api('stats'), api('ballot'), api('admin/voters'), loadConfig()]);
  const { totals } = stats;

  $('#page').innerHTML = `
    <h2 class="page-title">Election Control Room</h2>
    <div class="stack">
      <section class="card">
        <div class="split"><h3>Polling: ${ballot.open ? '🟢 Open' : '🔴 Closed'}</h3>
          <button class="btn ${ballot.open ? 'danger' : 'primary'}" id="pollButton">${ballot.open ? 'Close polling' : 'Reopen polling'}</button></div>
        <div class="stat-grid">
          <div class="stat"><b>${totals.registered}</b><span>Registered voters</span></div>
          <div class="stat"><b>${totals.voted}</b><span>Votes cast</span></div>
          <div class="stat"><b>${percent(totals.voted, totals.registered)}%</b><span>Turnout</span></div></div>
      </section>

      <section class="card"><h3>Add candidate</h3>
        <div class="form grid-2">
          <input id="cName" placeholder="Candidate name"><input id="cParty" placeholder="Party (default: Independent)">
          <input id="cSymbol" placeholder="Symbol emoji, e.g. 🌳"><input id="cAge" type="number" placeholder="Age">
          <input id="cEducation" placeholder="Education"><input id="cOccupation" placeholder="Occupation">
          <select id="cConstituency" class="wide"><option value="">Select constituency</option>
            ${config.constituencies.map((c) => `<option>${esc(c)}</option>`).join('')}</select>
          <textarea id="cAbout" placeholder="About the candidate"></textarea><textarea id="cManifesto" placeholder="Manifesto"></textarea>
        </div>
        <div class="actions"><button class="btn primary" id="addButton">Add candidate</button></div>
      </section>

      <section class="card"><h3>Candidates</h3>
        ${ballot.candidates.map((c) => `
          <div class="row"><span>${esc(c.symbol)} ${esc(c.name)}, ${esc(c.party)} <small class="muted">(${esc(c.constituency)})</small></span>
            <button class="btn danger" data-remove="${c.id}">Remove</button></div>`).join('') || '<p class="muted">No candidates yet.</p>'}
      </section>

      <section class="card">
        <div class="split"><h3>Electoral roll</h3><button class="btn" id="rollCsv">⬇ Export CSV</button></div>
        <input id="rollSearch" placeholder="Search by name, Voter ID or constituency">
        <div class="table-wrap"><table><thead><tr><th>Name</th><th>Voter ID</th><th>Constituency</th><th>Voted</th></tr></thead>
          <tbody id="rollBody">${roll.map((v) => `<tr><td>${esc(v.name)}</td><td>${esc(v.epic)}</td><td>${esc(v.constituency)}</td><td>${v.has_voted ? '✔' : '—'}</td></tr>`).join('')}</tbody></table></div>
        <p class="hint">The roll shows whether someone has voted, never their choice.</p>
      </section>
    </div>`;

  $('#pollButton').onclick = attempt(async () => { await api('admin/election', { method: 'POST', body: { open: !ballot.open } }); location.reload(); });

  $('#addButton').onclick = attempt(async () => {
    await api('admin/candidates', {
      method: 'POST',
      body: {
        name: $('#cName').value, party: $('#cParty').value, symbol: $('#cSymbol').value, age: Number($('#cAge').value) || null,
        education: $('#cEducation').value, occupation: $('#cOccupation').value, constituency: $('#cConstituency').value,
        about: $('#cAbout').value, manifesto: $('#cManifesto').value
      }
    });
    toast('Candidate added');
    showControlRoom();
  });

  $$('[data-remove]').forEach((b) => b.addEventListener('click', attempt(async () => {
    if (!confirm('Remove this candidate?')) return;
    await api('admin/candidates/' + b.dataset.remove, { method: 'DELETE' });
    showControlRoom();
  })));

  $('#rollSearch').addEventListener('input', (event) => {
    const term = event.target.value.toLowerCase();
    $$('#rollBody tr').forEach((tr) => (tr.hidden = !tr.textContent.toLowerCase().includes(term)));
  });
  $('#rollCsv').onclick = () => downloadCsv('electoral-roll.csv', [['Name', 'Voter ID', 'Constituency', 'Voted'], ...roll.map((v) => [v.name, v.epic, v.constituency, v.has_voted ? 'Yes' : 'No'])]);
}
