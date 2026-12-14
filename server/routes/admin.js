const router = require('express').Router();
const { pool, constituencies } = require('../config');
const { fail, requireLogin, safely } = require('../middleware');

router.use('/admin', requireLogin('admin'));

router.post('/admin/candidates', safely(async (req, res) => {
  const b = req.body;
  if (!b.name || !constituencies.includes(b.constituency)) return fail(res, 'Name and a valid constituency are required');
  await pool.query(
    `INSERT INTO candidates (name, party, symbol, constituency, age, education, occupation, about, manifesto)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      b.name.trim(), b.party || 'Independent', b.symbol || '🗳️', b.constituency, b.age || null,
      b.education || 'Not declared', b.occupation || 'Not declared',
      b.about || 'No additional information has been provided for this candidate.', b.manifesto || 'Not declared'
    ]
  );
  res.json({ ok: true });
}));

router.delete('/admin/candidates/:id', safely(async (req, res) => {
  const [[cast]] = await pool.query('SELECT COUNT(*) AS n FROM votes');
  if (cast.n > 0) return fail(res, 'Candidates cannot be removed after voting has begun', 409);
  await pool.query('DELETE FROM candidates WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
}));

router.post('/admin/election', safely(async (req, res) => {
  await pool.query("UPDATE settings SET v = ? WHERE k = 'election_open'", [req.body.open ? '1' : '0']);
  res.json({ ok: true });
}));

router.get('/admin/voters', safely(async (req, res) => {
  const [rows] = await pool.query(
    "SELECT name, epic, constituency, age, has_voted FROM voters WHERE role = 'voter' ORDER BY constituency, name"
  );
  res.json(rows);
}));

module.exports = router;
