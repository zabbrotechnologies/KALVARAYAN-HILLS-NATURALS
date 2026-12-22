const fs = require('fs');
const path = require('path');
const { sql, isDatabaseConfigured } = require('./client');

async function migrate() {
  if (!isDatabaseConfigured()) {
    console.error('ERROR: DATABASE_URL is not configured in .env. Copy .env.example to .env and add your Neon connection string.');
    process.exit(1);
  }

  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  // Split statements cleanly (ignoring SQL comments and blanks)
  const statements = schemaSql
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('--'));

  for (const stmt of statements) {
    await sql.query ? await sql.query(stmt) : await sql(stmt);
  }

  console.log(`Neon schema migration complete (${statements.length} statements executed).`);
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
