// Runs supabase/schema.sql against the database before each build, so a deploy always has the tables it needs.
// The schema is written to be safe to run again. Skips quietly when no database address is set.
// Vercel's Supabase integration sets POSTGRES_URL_NON_POOLING; DATABASE_URL works too.
import { readFile } from "node:fs/promises";
import pg from "pg";

const raw = process.env.POSTGRES_URL_NON_POOLING || process.env.DATABASE_URL || "";
if (!raw) {
  console.log("[migrate] no database address set: skipping schema setup");
  process.exit(0);
}
const url = new URL(raw);
url.searchParams.delete("sslmode"); // TLS is set below
url.searchParams.delete("supa");
const local = ["localhost", "127.0.0.1"].includes(url.hostname);
// Supabase's server certificate is signed by Supabase's own CA, which Node doesn't ship with.
// The connection is still encrypted.
const client = new pg.Client({ connectionString: url.toString(), ssl: local ? false : { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
try {
  await client.connect();
  const sql = await readFile(new URL("../supabase/schema.sql", import.meta.url), "utf8");
  await client.query(sql);
  console.log("[migrate] database schema is up to date");
} catch (e) {
  console.error("[migrate] schema setup failed:", e.message);
  process.exit(1);
} finally {
  await client.end().catch(() => {});
}
