// lib/db.ts
// Neon Postgres 連線層（敏感資料：會員、奉獻、歌單、小組回報、組員、報名、瀏覽紀錄）
// 需安裝：npm install pg && npm install -D @types/pg
import { Pool, type QueryResultRow } from 'pg'

const connectionString =
  process.env.STORAGE_DATABASE_URL || process.env.DATABASE_URL || ''

declare global {
  // eslint-disable-next-line no-var
  var __churchPgPool: Pool | undefined
}

export const pool: Pool =
  global.__churchPgPool ??
  new Pool({
    connectionString,
    ssl: connectionString.includes('localhost') ? undefined : { rejectUnauthorized: false },
    max: 5,
  })

if (process.env.NODE_ENV !== 'production') global.__churchPgPool = pool

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const result = await pool.query<T>(text, params as never[])
  return result.rows
}

export async function queryOne<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(text, params)
  return rows[0] ?? null
}

let tablesReady: Promise<void> | null = null

/** 建立所有資料表（冪等）。API 首次呼叫時自動執行，也可由遷移腳本呼叫相同 DDL。 */
export function ensureTables(): Promise<void> {
  if (!tablesReady) {
    tablesReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          phone TEXT,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'member',
          is_approved BOOLEAN NOT NULL DEFAULT FALSE,
          is_admin BOOLEAN NOT NULL DEFAULT FALSE,
          auth_version INTEGER NOT NULL DEFAULT 1,
          must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
          temporary_password_issued_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (lower(email));

        CREATE TABLE IF NOT EXISTS donations (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          amount NUMERIC NOT NULL,
          type TEXT NOT NULL,
          note TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );

        CREATE TABLE IF NOT EXISTS worship_setlists (
          user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          song_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
          favorite_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
          song_meta JSONB NOT NULL DEFAULT '[]'::jsonb,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );

        CREATE TABLE IF NOT EXISTS members (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          phone TEXT,
          email TEXT,
          birthday DATE,
          group_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );

        CREATE TABLE IF NOT EXISTS group_reports (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          report_date TIMESTAMPTZ NOT NULL,
          group_id TEXT NOT NULL,
          group_name TEXT,
          submitted_by TEXT,
          reports JSONB NOT NULL DEFAULT '[]'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS group_reports_group_date_idx
          ON group_reports (group_id, report_date DESC);

        CREATE TABLE IF NOT EXISTS password_reset_requests (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          email TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          used_at TIMESTAMPTZ,
          revoked_at TIMESTAMPTZ
        );

        CREATE TABLE IF NOT EXISTS event_registrations (
          id TEXT PRIMARY KEY,
          event_id TEXT NOT NULL,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          phone TEXT NOT NULL DEFAULT '',
          note TEXT NOT NULL DEFAULT '',
          registered_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE UNIQUE INDEX IF NOT EXISTS event_registrations_event_email_idx
          ON event_registrations (event_id, lower(email));

        CREATE TABLE IF NOT EXISTS page_views (
          id BIGSERIAL PRIMARY KEY,
          view_date DATE NOT NULL,
          page TEXT NOT NULL,
          title TEXT NOT NULL DEFAULT '',
          referer TEXT NOT NULL DEFAULT '',
          user_agent TEXT NOT NULL DEFAULT '',
          host TEXT NOT NULL DEFAULT '',
          ip TEXT NOT NULL DEFAULT '',
          country TEXT NOT NULL DEFAULT '',
          region TEXT NOT NULL DEFAULT '',
          city TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS page_views_date_idx ON page_views (view_date);
      `)
    })().catch((error) => {
      tablesReady = null
      throw error
    })
  }
  return tablesReady
}
