import postgres from "postgres";

type Sql = ReturnType<typeof postgres>;

const globalForSql = globalThis as unknown as { vertoSql?: Sql };

function databaseUrl() {
  return process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
}

function createSql() {
  const url = databaseUrl();

  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Put the Neon pooled connection string in .env.local, and set the same variable on the Vercel project.",
    );
  }

  const isLocal = url.includes("localhost") || url.includes("127.0.0.1");
  // Fluid Compute can serve many requests from one instance, but each
  // instance should hold a single connection. Neon's pooler is PgBouncer
  // in transaction mode, which rejects prepared statements.
  const runningOnVercel = process.env.VERCEL === "1";

  return postgres(url, {
    max: runningOnVercel ? 1 : 10,
    prepare: false,
    idle_timeout: 20,
    connect_timeout: 10,
    ssl: isLocal ? false : "require",
  });
}

export function getSql() {
  if (!globalForSql.vertoSql) {
    globalForSql.vertoSql = createSql();
  }

  return globalForSql.vertoSql;
}
