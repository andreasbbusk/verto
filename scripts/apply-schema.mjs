import { existsSync, readFileSync } from "node:fs";
import postgres from "postgres";

function loadEnvFile(fileUrl) {
  const path = fileUrl.pathname;
  if (!existsSync(path)) return;

  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const separator = trimmed.indexOf("=");
    if (separator === -1) continue;

    const key = trimmed.slice(0, separator);
    if (!process.env[key]) {
      process.env[key] = trimmed.slice(separator + 1);
    }
  }
}

loadEnvFile(new URL("../.env.local", import.meta.url));

const pooledUrl = process.env.DATABASE_URL;

if (!pooledUrl) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

// DDL is more reliable on Neon's direct host. The app itself uses the pooler.
const directUrl = pooledUrl
  .replace("-pooler", "")
  .replace(/([?&])channel_binding=[^&]*/g, "$1")
  .replace(/[?&]$/, "");

const sql = postgres(directUrl, {
  ssl: "require",
  prepare: false,
  max: 1,
  onnotice: () => {},
});

try {
  await sql.unsafe(
    readFileSync(new URL("../db/init/001_schema.sql", import.meta.url), "utf8"),
  );
  const tables = await sql`
    select tablename
    from pg_tables
    where schemaname = 'public'
    order by 1
  `;
  console.log(tables.map((table) => table.tablename).join(", "));
} finally {
  await sql.end();
}
