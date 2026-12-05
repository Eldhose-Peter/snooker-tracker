import { Pool } from "pg";

const globalForPg = globalThis as unknown as {
  snookerPool?: Pool;
  snookerInitPromise?: Promise<void>;
};

export const pool =
  globalForPg.snookerPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
  });

if (!globalForPg.snookerPool) {
  globalForPg.snookerPool = pool;
}

export async function ensureSchema(): Promise<void> {
  if (!globalForPg.snookerInitPromise) {
    globalForPg.snookerInitPromise = pool
      .query(
        `CREATE TABLE IF NOT EXISTS snooker_tracker_meta (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );`
      )
      .then(() => undefined)
      .catch((err) => {
        globalForPg.snookerInitPromise = undefined;
        throw err;
      });
  }
  await globalForPg.snookerInitPromise;
}

export function getDbInfo() {
  const url = process.env.DATABASE_URL || "";
  const dbName = url.split("/").pop()?.split("?")[0] || "unknown";
  return {
    db: dbName,
    env: process.env.NODE_ENV || "development",
    basePath: process.env.NEXT_PUBLIC_BASE_PATH || "/",
  };
}
