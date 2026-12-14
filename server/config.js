// Central settings: environment values, database pool and constituency list.
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const settings = {
  port: process.env.PORT || 3000,
  jwtSecret: process.env.JWT_SECRET || 'change-this-secret',
  database: {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'minnu-04@2008',
    database: process.env.DB_NAME || 'voting_db',
    charset: 'utf8mb4'
  }
};

const pool = mysql.createPool(settings.database);

// The same XML file feeds the browser and the server-side validation list.
const xmlText = fs.readFileSync(path.join(__dirname, '../public/config.xml'), 'utf8');
const constituencies = [...xmlText.matchAll(/<constituency>(.*?)<\/constituency>/g)].map((m) => m[1]);

module.exports = { settings, pool, constituencies };
