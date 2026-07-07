import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Pool } from "pg";

const migrationsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "migrations");
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to run database migrations.");
}

const pool = new Pool({ connectionString: databaseUrl });

try {
  await pool.query(`
    create table if not exists schema_migrations (
      id text primary key,
      applied_at timestamptz not null default now()
    )
  `);

  const migrationFiles = (await readdir(migrationsDir))
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const file of migrationFiles) {
    await applyMigration(file);
  }
} finally {
  await pool.end();
}

async function applyMigration(file: string) {
  await pool.query("begin");

  try {
    const existing = await pool.query("select id from schema_migrations where id = $1", [file]);

    if (existing.rowCount && existing.rowCount > 0) {
      await pool.query("commit");
      console.log(`Skipping already applied migration ${file}`);
      return;
    }

    const sql = await readFile(path.join(migrationsDir, file), "utf8");
    await pool.query(sql);
    await pool.query("insert into schema_migrations (id) values ($1)", [file]);
    await pool.query("commit");
    console.log(`Applied migration ${file}`);
  } catch (error) {
    await pool.query("rollback");
    throw error;
  }
}
