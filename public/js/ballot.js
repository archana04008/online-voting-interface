import { $, $$, api, attempt, closeModal, esc, mountShell, openModal, requireSession } from './core.js';

const user = requireSession();
if (user) { await mountShell(user); await showBallot(); }

async function showBallot() {
  const data = await api('ballot');
  const officer = user.role === 'admin';
  const locked = data.hasVoted || !data.open || officer;

  const banner = data.hasVoted
    ? `<div class="banner ok">✅ Your vote is recorded. Receipt number: <b>${esc(data.receipt)}</b></div>`
    : !data.open ? '<div class="banner bad">🔒 Polling is closed.</div>'
    : officer ? '<div class="banner ok">Preview mode: Election Officers cannot vote.</div>' : '';

  const cards = data.candidates.map((c) => `
    <article class="cand-card">
      <div class="symbol">${esc(c.symbol)}</div><h3>${esc(c.name)}</h3><div class="party">${esc(c.party)}</div>
      ${officer ? `<div class="hint">${esc(c.constituency)}</div>` : ''}
      <p>${esc((c.about || '').slice(0, 85))}…</p>
      <div class="buttons"><button class="btn" data-profile="${c.id}">View profile</button>
        <button class="btn primary" data-vote="${c.id}" ${locked ? 'disabled' : ''}>Vote</button></div>
    </article>`).join('');

  const nota = officer ? '' : `
    <article class="cand-card nota">
      <div class="symbol">✖</div><h3>NOTA</h3><div class="party">None of the Above</div>
      <p>Reject all candidates. Your vote is counted, but no candidate benefits.</p>
      <div class="buttons"><button class="btn primary" data-vote="nota" ${locked ? 'disabled' : ''}>Vote NOTA</button></div>
    </article>`;

  $('#page').innerHTML = `
    <h2 class="page-title">${officer ? 'All constituencies' : esc(data.constituency) + ' Constituency'}: Ballot</h2>
    ${banner}<div class="grid">${cards}${nota}</div>`;

  const find = (id) => data.candidates.find((c) => String(c.id) === id);
  $$('[data-profile]').forEach((b) => b.addEventListener('click', () => showProfile(find(b.dataset.profile), locked)));
  $$('[data-vote]').forEach((b) => b.addEventListener('click', () => confirmVote(b.dataset.vote === 'nota' ? null : find(b.dataset.vote))));
}

function showProfile(c, locked) {
  const line = (label, value) => `<div class="row"><span class="label">${label}</span><span>${esc(value)}</span></div>`;
  const dialog = openModal(`
    <div class="symbol big">${esc(c.symbol)}</div><h2>${esc(c.name)}</h2><div class="party">${esc(c.party)}</div>
    <div class="info">
      ${line('Constituency', c.constituency)}${line('Age', c.age ?? 'Not declared')}
      ${line('Education', c.education || 'Not declared')}${line('Occupation', c.occupation || 'Not declared')}
      <h3>About</h3><p>${esc(c.about || 'No additional information has been provided for this candidate.')}</p>
      <h3>Manifesto</h3><p>${esc(c.manifesto || 'Not declared')}</p></div>
    <div class="actions" style="justify-content:center"><button class="btn" id="closeBtn">Close</button>
      ${locked ? '' : '<button class="btn primary" id="voteBtn">Vote for this candidate</button>'}</div>`);
  $('#closeBtn', dialog).onclick = closeModal;
  if (!locked) $('#voteBtn', dialog).onclick = () => confirmVote(c);
}

// candidate === null means NOTA
function confirmVote(candidate) {
  const dialog = openModal(`
    <h2>Confirm Your Vote</h2>
    <div class="slip"><div class="symbol big">${candidate ? esc(candidate.symbol) : '✖'}</div>
      <h3>${candidate ? esc(candidate.name) : 'NOTA'}</h3><div class="party">${candidate ? esc(candidate.party) : 'None of the Above'}</div></div>
    <p class="warn">Once confirmed, your vote cannot be changed.</p>
    <div class="actions" style="justify-content:center"><button class="btn" id="backBtn">Go back</button>
      <button class="btn primary" id="confirmBtn">Confirm and cast vote</button></div>`);
  $('#backBtn', dialog).onclick = closeModal;
  $('#confirmBtn', dialog).onclick = attempt(async () => {
    $('#confirmBtn', dialog).disabled = true;
    const { receipt } = await api('vote', { method: 'POST', body: { candidateId: candidate ? candidate.id : 'nota' } });
    const done = openModal(`
      <h2>✅ Vote Recorded</h2>
      <div class="slip"><p>Your receipt number</p><div class="code">${esc(receipt)}</div>
        <p>${new Date().toLocaleString('en-IN')}</p>
        <p class="warn">Your vote is secret. This receipt does not reveal your choice.</p></div>
      <button class="btn primary" id="doneBtn">Done</button>`);
    $('#doneBtn', done).onclick = () => { closeModal(); showBallot(); };
  });
}
