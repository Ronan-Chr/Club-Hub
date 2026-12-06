// Database connection (part of the Model layer in MVC).
// One shared "pool" of connections to PostgreSQL that every model uses.
require('dotenv').config();
const { Pool } = require('pg');

// Render's database requires an encrypted (SSL) connection.
// A database on this computer (or the one GitHub Actions starts for the tests) doesn't use SSL.
const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL || '');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

module.exports = pool;
