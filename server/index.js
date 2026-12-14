const path = require('path');
const express = require('express');
const bcrypt = require('bcryptjs');
const { settings, pool } = require('./config');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

app.use('/api', require('./routes/auth'));
app.use('/api', require('./routes/voter'));
app.use('/api', require('./routes/results'));
app.use('/api', require('./routes/admin'));

// Creates the default Election Officer account on first start.
async function ensureOfficer() {
  const [existing] = await pool.query("SELECT id FROM voters WHERE role = 'admin'");
  if (existing.length) return;
  const hash = await bcrypt.hash('admin123', 10);
  await pool.query("INSERT INTO voters (name, email, password, role) VALUES ('Election Officer', 'admin@vote.com', ?, 'admin')", [hash]);
}

ensureOfficer()
  .then(() => app.listen(settings.port, () => console.log(`Voting portal running at http://localhost:${settings.port}`)))
  .catch((err) => { console.error('Start-up failed:', err.message); process.exit(1); });
