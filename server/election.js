const crypto = require('crypto');
const { pool } = require('./config');

async function isPollingOpen() {
  const [[row]] = await pool.query("SELECT v FROM settings WHERE k = 'election_open'");
  return row.v === '1';
}

const newReceipt = () => 'VR-' + crypto.randomBytes(5).toString('hex').toUpperCase();

module.exports = { isPollingOpen, newReceipt };
