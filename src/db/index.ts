import { neon } from "@neondatabase/serverless";
import { Pool } from "pg";

/**
 * Denta3D DZ database adapter.
 *
 * - On Vercel / production the DATABASE_URL points to Neon, so we use the
 *   serverless HTTP driver from `@neondatabase/serverless` (zero config, works
 *   in serverless functions).
 * - For a plain local PostgreSQL instance (e.g. a dev sandbox) the driver falls
 *   back to a pooled `pg` connection so the very same API routes work.
 *
 * All business data lives in Postgres. The browser never talks to the database
 * directly: every read/write goes through `src/app/api/**`.
 */

const databaseUrl = process.env.DATABASE_URL ?? "";

const looksLikeNeon =
  /neon\.tech|neon\.build|neondb|vercel-storage/i.test(databaseUrl) ||
  process.env.DB_DRIVER === "neon";

type Row = Record<string, unknown>;

const globalForDb = globalThis as typeof globalThis & {
  __denta3dPool?: Pool;
  __denta3dNeon?: ReturnType<typeof neon>;
};

function pool(): Pool {
  if (!globalForDb.__denta3dPool) {
    globalForDb.__denta3dPool = new Pool({
      connectionString: databaseUrl,
      max: 5,
      idleTimeoutMillis: 10_000,
    });
  }
  return globalForDb.__denta3dPool;
}

function neonClient(): ReturnType<typeof neon> {
  if (!globalForDb.__denta3dNeon) {
    globalForDb.__denta3dNeon = neon(databaseUrl);
  }
  return globalForDb.__denta3dNeon;
}

export function hasDatabase(): boolean {
  return databaseUrl.length > 0;
}

/** Run a parameterised SQL query and return the rows. */
export async function query<T = Row>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not configured");
  }
  if (looksLikeNeon) {
    const raw = (await neonClient().query(text, params as unknown[])) as unknown;
    if (Array.isArray(raw)) return raw as T[];
    const maybeRows = (raw as { rows?: unknown }).rows;
    return Array.isArray(maybeRows) ? (maybeRows as T[]) : [];
  }
  const result = await pool().query(text, params as unknown[]);
  return result.rows as T[];
}

/** Run a query and return the first row (or null). */
export async function queryOne<T = Row>(
  text: string,
  params: unknown[] = [],
): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

/** Insert helper: returns the id of the created row. */
export async function insertReturningId(
  text: string,
  params: unknown[] = [],
): Promise<number> {
  const row = await queryOne<{ id: number }>(text, params);
  return Number(row?.id ?? 0);
}
