import { $, api, attempt, closeModal, dateTime, esc, longDate, loadConfig, mountShell, openModal, requireSession, session, toast } from './core.js';

const user = requireSession();
if (user) { await mountShell(user); await showProfile(); }

async function showProfile() {
  const [p, config] = await Promise.all([api('profile'), loadConfig()]);
  const officer = p.role === 'admin';
  const row = (label, value) => `<div class="row"><span class="label">${label}</span><span>${esc(value)}</span></div>`;

  $('#page').innerHTML = `
    <h2 class="page-title">My Profile</h2>
    <section class="id-card">
      <div class="id-head">${officer ? 'ELECTION OFFICER CARD' : 'VOTER IDENTITY CARD'}<small>${esc(config.title)}</small></div>
      <div class="id-body"><div class="avatar">${esc(p.name[0].toUpperCase())}</div>
        <div class="id-data"><h3>${esc(p.name)}</h3>${officer ? '' : `<div class="epic">${esc(p.epic)}</div>`}
          <dl>${officer ? '' : `<dt>Constituency</dt><dd>${esc(p.constituency)}</dd>`}
            <dt>Age</dt><dd>${esc(p.age ?? '—')}</dd><dt>Residence</dt><dd>${esc(p.residence || '—')}</dd></dl></div></div>
    </section>
    <section class="card">
      <h3>Account details</h3>
      ${row('Email', p.email)}${row('Role', officer ? 'Election Officer' : 'Registered voter')}${row('Member since', longDate(p.created_at))}
      ${officer ? '' : row('Voting status', p.has_voted ? 'Vote cast ✔' : 'Not yet voted')}
      ${p.has_voted ? row('Receipt number', p.receipt) + row('Voted on', dateTime(p.voted_at)) : ''}
      <div class="actions no-print"><button class="btn primary" id="editButton">Edit profile</button>
        <button class="btn" id="printButton">🖨 Print voter card</button></div>
    </section>`;

  $('#printButton').onclick = () => window.print();
  $('#editButton').onclick = () => {
    const dialog = openModal(`
      <h2>Edit Profile</h2>
      <form class="form" id="editForm">
        <label for="editName">Full name</label><input id="editName" value="${esc(p.name)}">
        <label for="editAge">Age</label><input id="editAge" type="number" min="18" max="120" value="${esc(p.age)}">
        <label for="editResidence">Residence</label><input id="editResidence" value="${esc(p.residence)}">
        <p class="hint">Voter ID and constituency come from the electoral roll and cannot be changed here.</p>
        <button class="btn primary" type="submit">Save changes</button><button class="btn" type="button" id="cancelButton">Cancel</button>
      </form>`);
    $('#cancelButton', dialog).onclick = closeModal;
    $('#editForm', dialog).addEventListener('submit', attempt(async (event) => {
      event.preventDefault();
      const { name } = await api('profile', { method: 'PUT', body: { name: $('#editName').value, age: Number($('#editAge').value), residence: $('#editResidence').value } });
      session.rename(name);
      closeModal();
      toast('Profile updated');
      location.reload();
    }));
  };
}
