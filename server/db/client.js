require('dotenv').config();
const { neon } = require('@neondatabase/serverless');

const databaseUrl = process.env.DATABASE_URL;

function isDatabaseConfigured() {
  return Boolean(
    databaseUrl &&
      !databaseUrl.includes('USER:PASSWORD') &&
      databaseUrl.startsWith('postgres')
  );
}

const sql = isDatabaseConfigured() ? neon(databaseUrl) : null;

module.exports = { sql, isDatabaseConfigured };
