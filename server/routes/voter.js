const router = require('express').Router();
const { pool } = require('../config');
const { fail, requireLogin, safely } = require('../middleware');
const { isPollingOpen, newReceipt } = require('../election');

// ---- Profile ----
router.get('/profile', requireLogin(), safely(async (req, res) => {
  const [[profile]] = await pool.query(
    'SELECT name, email, epic, age, residence, constituency, role, has_voted, receipt, voted_at, created_at FROM voters WHERE id = ?',
    [req.user.id]
  );
  res.json(profile);
}));

router.put('/profile', requireLogin(), safely(async (req, res) => {
  const { name, age, residence } = req.body;
  if (!name || !residence) return fail(res, 'Name and residence are required');
  if (!(age >= 18 && age <= 120)) return fail(res, 'Age must be between 18 and 120');
  await pool.query('UPDATE voters SET name = ?, age = ?, residence = ? WHERE id = ?', [name.trim(), age, residence.trim(), req.user.id]);
  res.json({ ok: true, name: name.trim() });
}));

// ---- Ballot ----
router.get('/ballot', requireLogin(), safely(async (req, res) => {
  const [[voter]] = await pool.query('SELECT has_voted, receipt, voted_at, constituency FROM voters WHERE id = ?', [req.user.id]);
  const officer = req.user.role === 'admin';
  const [candidates] = officer
    ? await pool.query('SELECT * FROM candidates ORDER BY constituency, name')
    : await pool.query('SELECT * FROM candidates WHERE constituency = ? ORDER BY name', [voter.constituency]);

  res.json({
    candidates,
    constituency: voter.constituency,
    hasVoted: Boolean(voter.has_voted),
    receipt: voter.receipt,
    votedAt: voter.voted_at,
    open: await isPollingOpen()
  });
}));

// ---- Cast a vote (candidateId = id, or the word 'nota') ----
router.post('/vote', requireLogin(), safely(async (req, res) => {
  if (req.user.role === 'admin') return fail(res, 'Election Officers cannot vote', 403);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    if (!(await isPollingOpen())) {
      await conn.rollback();
      return fail(res, 'Polling is closed', 403);
    }
    const [[voter]] = await conn.query('SELECT has_voted, constituency FROM voters WHERE id = ? FOR UPDATE', [req.user.id]);
    if (voter.has_voted) {
      await conn.rollback();
      return fail(res, 'You have already voted', 409);
    }

    let candidateId = null; // NULL means NOTA
    if (req.body.candidateId !== 'nota') {
      const [[found]] = await conn.query('SELECT id FROM candidates WHERE id = ? AND constituency = ?', [req.body.candidateId, voter.constituency]);
      if (!found) {
        await conn.rollback();
        return fail(res, 'That candidate is not on your ballot');
      }
      candidateId = found.id;
    }

    // The ballot row carries no voter identity (secret ballot).
    await conn.query('INSERT INTO votes (candidate_id, constituency) VALUES (?, ?)', [candidateId, voter.constituency]);
    const receipt = newReceipt();
    await conn.query('UPDATE voters SET has_voted = 1, receipt = ?, voted_at = NOW() WHERE id = ?', [receipt, req.user.id]);

    await conn.commit();
    res.json({ ok: true, receipt });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    fail(res, 'Your vote could not be recorded', 500);
  } finally {
    conn.release();
  }
}));

module.exports = router;
