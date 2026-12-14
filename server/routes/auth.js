const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool, settings, constituencies } = require('../config');
const { fail, safely } = require('../middleware');

const EPIC_PATTERN = /^[A-Z]{3}[0-9]{7}$/;

router.post('/register', safely(async (req, res) => {
  const { name, email, password, age, residence, constituency, declaration } = req.body;
  const epic = String(req.body.epic || '').trim().toUpperCase();

  if (!name || !email || !residence) return fail(res, 'Please fill in every field');
  if (!password || password.length < 6) return fail(res, 'Password must have at least 6 characters');
  if (!EPIC_PATTERN.test(epic)) return fail(res, 'Voter ID must be 3 letters followed by 7 digits, for example ABC1234567');
  if (!constituencies.includes(constituency)) return fail(res, 'Please choose your constituency');
  if (!(age >= 18 && age <= 120)) return fail(res, 'You must be 18 or older to register');
  if (declaration !== true) return fail(res, 'Please accept the declaration to continue');

  try {
    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      'INSERT INTO voters (name, email, epic, age, residence, constituency, password) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [name.trim(), email.trim(), epic, age, residence.trim(), constituency, hash]
    );
    res.json({ ok: true });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return fail(res, 'This email or Voter ID is already registered', 409);
    throw err;
  }
}));

router.post('/login', safely(async (req, res) => {
  const [[account]] = await pool.query('SELECT * FROM voters WHERE email = ?', [req.body.email]);
  const valid = account && (await bcrypt.compare(req.body.password || '', account.password));
  if (!valid) return fail(res, 'Invalid email or password', 401);

  const user = { id: account.id, name: account.name, role: account.role, constituency: account.constituency };
  res.json({ token: jwt.sign(user, settings.jwtSecret, { expiresIn: '2h' }), user });
}));

module.exports = router;
