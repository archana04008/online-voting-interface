const router = require('express').Router();
const { pool, constituencies } = require('../config');
const { fail, requireLogin, safely } = require('../middleware');
const { isPollingOpen } = require('../election');

// Public: headline numbers for the home page.
router.get('/public/summary', safely(async (req, res) => {
  const [[count]] = await pool.query("SELECT COUNT(*) AS registered FROM voters WHERE role = 'voter'");
  res.json({ registered: count.registered, constituencies: constituencies.length, open: await isPollingOpen() });
}));

// Logged-in users: registered voters and turnout per constituency (never who voted for whom).
router.get('/stats', requireLogin(), safely(async (req, res) => {
  const [rows] = await pool.query(
    "SELECT constituency, COUNT(*) AS registered, SUM(has_voted) AS voted FROM voters WHERE role = 'voter' GROUP BY constituency"
  );
  const table = constituencies.map((name) => {
    const row = rows.find((r) => r.constituency === name) || {};
    return { constituency: name, registered: Number(row.registered) || 0, voted: Number(row.voted) || 0 };
  });
  const totals = table.reduce(
    (sum, r) => ({ registered: sum.registered + r.registered, voted: sum.voted + r.voted }),
    { registered: 0, voted: 0 }
  );
  res.json({ totals, rows: table });
}));

// Results: officers any time, voters only after polling closes (own constituency).
router.get('/results', requireLogin(), safely(async (req, res) => {
  const officer = req.user.role === 'admin';
  const open = await isPollingOpen();
  if (!officer && open) return fail(res, 'Results will be published after polling closes', 403);

  const [[me]] = await pool.query('SELECT constituency FROM voters WHERE id = ?', [req.user.id]);
  const [tally] = await pool.query(
    `SELECT c.id, c.name, c.party, c.symbol, c.constituency, COUNT(v.id) AS votes
       FROM candidates c LEFT JOIN votes v ON v.candidate_id = c.id GROUP BY c.id`
  );
  const [notaRows] = await pool.query('SELECT constituency, COUNT(*) AS n FROM votes WHERE candidate_id IS NULL GROUP BY constituency');
  const [rollRows] = await pool.query(
    "SELECT constituency, COUNT(*) AS registered, SUM(has_voted) AS voted FROM voters WHERE role = 'voter' GROUP BY constituency"
  );

  const blocks = constituencies
    .filter((name) => officer || name === me.constituency)
    .map((name) => {
      const roll = rollRows.find((r) => r.constituency === name) || {};
      const nota = notaRows.find((r) => r.constituency === name) || {};
      return {
        constituency: name,
        registered: Number(roll.registered) || 0,
        voted: Number(roll.voted) || 0,
        nota: Number(nota.n) || 0,
        candidates: tally.filter((c) => c.constituency === name)
      };
    });
  res.json({ blocks, open });
}));

module.exports = router;
