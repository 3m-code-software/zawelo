// Apply supabase/schema.sql using the Postgres URL Vercel injected from the
// Supabase integration. Run with: npm run db:migrate
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const url = process.env.POSTGRES_URL || process.env.DATABASE_URL;
if (!url) throw new Error('POSTGRES_URL is missing — run `npx vercel env pull .env.local` first.');

const sql = postgres(url, { max: 1, ssl: 'require' });
try {
  await sql.unsafe(readFileSync(join(root, 'supabase', 'schema.sql'), 'utf8'));
  console.log('Zawelo booking schema applied.');
} finally {
  await sql.end();
}
