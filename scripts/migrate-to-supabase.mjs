import { readFileSync } from 'fs';
import { createClient as createTursoClient } from '@libsql/client';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';

// Load .env.local
const envFile = readFileSync(new URL('../.env.local', import.meta.url), 'utf8');
for (const line of envFile.split('\n')) {
  const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
  if (match) {
    let val = match[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    process.env[match[1]] = val;
  }
}
console.log('TURSO_DATABASE_URL:', process.env.TURSO_DATABASE_URL ? 'SET' : 'NOT SET');
console.log('TURSO_AUTH_TOKEN:', process.env.TURSO_AUTH_TOKEN ? 'SET' : 'NOT SET');

// Turso (source)
const turso = createTursoClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

// Supabase (destination)
const supabase = createSupabaseClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
);

async function migrate() {
  // 1. Create table in Supabase
  console.log('Creating users table in Supabase...');
  const { error: createError } = await supabase.rpc('exec_sql', {
    query: `
      CREATE TABLE IF NOT EXISTS users (
        code TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        progress JSONB DEFAULT '{}',
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `,
  });

  // rpc might not exist, try raw SQL via REST
  if (createError) {
    console.log('RPC not available, will try direct insert (table may already exist).');
    console.log('Please create the table manually in Supabase SQL Editor:');
    console.log(`
      CREATE TABLE IF NOT EXISTS users (
        code TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        progress JSONB DEFAULT '{}',
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    console.log('Then re-run this script.\n');
  }

  // 2. Read all users from Turso
  console.log('Reading users from Turso...');
  const result = await turso.execute('SELECT code, name, progress, updated_at FROM users');
  console.log(`Found ${result.rows.length} users in Turso.`);

  if (result.rows.length === 0) {
    console.log('No data to migrate.');
    return;
  }

  // 3. Insert into Supabase
  console.log('Inserting into Supabase...');
  for (const row of result.rows) {
    let progress;
    try {
      progress = typeof row.progress === 'string' ? JSON.parse(row.progress) : row.progress;
    } catch {
      progress = {};
    }

    const { error } = await supabase.from('users').upsert({
      code: row.code,
      name: row.name,
      progress,
      updated_at: row.updated_at || new Date().toISOString(),
    });

    if (error) {
      console.error(`  Error inserting ${row.code}:`, error.message);
    } else {
      console.log(`  ✓ ${row.code} (${row.name})`);
    }
  }

  // 4. Verify
  const { data, error: readError } = await supabase.from('users').select('code, name');
  if (readError) {
    console.error('Verification failed:', readError.message);
  } else {
    console.log(`\nVerification: ${data.length} users in Supabase.`);
  }

  console.log('\nMigration complete!');
}

migrate().catch(console.error);
