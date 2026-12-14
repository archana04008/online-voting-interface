import { $, api, dateTime, esc, mountShell, percent, requireSession } from './core.js';

const user = requireSession();
if (user?.role === 'admin') location.replace('admin.html');
else if (user) await start();

async function start() {
  await mountShell(user);
  const [ballot, stats, profile] = await Promise.all([api('ballot'), api('stats'), api('profile')]);
  const own = stats.rows.find((row) => row.constituency === profile.constituency) || { registered: 0, voted: 0 };

  const canVote = ballot.open && !ballot.hasVoted;
  const voteStatus = ballot.hasVoted ? `Vote cast · Receipt ${esc(ballot.receipt)}` : 'Not yet voted';

  $('#page').innerHTML = `
    <h2 class="page-title">Welcome, ${esc(profile.name)}</h2>
    <div class="stat-grid">
      <div class="stat"><b>${ballot.open ? 'OPEN' : 'CLOSED'}</b><span>Polling status</span></div>
      <div class="stat"><b>${esc(profile.constituency)}</b><span>Your constituency</span></div>
      <div class="stat"><b>${ballot.hasVoted ? 'Done' : 'Pending'}</b><span>Your vote</span></div>
    </div>
    <div class="grid">
      <section class="card"><h3>Your voting checklist</h3>
        <ul class="checklist">
          <li class="done">Registered with Voter ID ${esc(profile.epic)}</li>
          <li class="done">Logged in securely</li>
          <li class="${ballot.hasVoted ? 'done' : ''}">${voteStatus}${ballot.votedAt ? ' · ' + dateTime(ballot.votedAt) : ''}</li>
          <li class="${ballot.open ? '' : 'done'}">Results published after polling closes</li>
        </ul>
        <div class="actions">
          <a class="btn primary" href="ballot.html" ${canVote ? '' : 'aria-disabled="true"'}>${canVote ? 'Go to ballot' : 'View ballot'}</a>
          <a class="btn" href="profile.html">My profile and voter card</a>
        </div></section>
      <section class="card"><h3>Voters at a glance</h3>
        <div class="row"><span class="label">Total registered voters</span><b>${stats.totals.registered}</b></div>
        <div class="row"><span class="label">Registered in ${esc(profile.constituency)}</span><b>${own.registered}</b></div>
        <div class="row"><span class="label">Overall turnout</span><b>${percent(stats.totals.voted, stats.totals.registered)}%</b></div>
        <div class="actions"><a class="btn" href="stats.html">Full statistics</a></div></section>
    </div>`;
}
