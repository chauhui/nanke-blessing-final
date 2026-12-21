// scripts/migrate-to-neon.js
// 把 Sanity 敏感資料搬到 Neon Postgres。Dry-run 預設，只印筆數不印個資。
// 執行：node scripts/migrate-to-neon.js           （dry-run，僅查 Sanity 筆數）
//       node scripts/migrate-to-neon.js --apply   （建表 + upsert 匯入 + 核對筆數）
// 前置：npm install pg；.env.local 需有 STORAGE_DATABASE_URL 與 SANITY_WRITE_TOKEN
const {loadEnvConfig} = require('@next/env')
loadEnvConfig(process.cwd())
const {createClient} = require('@sanity/client')
const {Pool} = require('pg')

const apply = process.argv.includes('--apply')
const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || process.env.SANITY_PROJECT_ID || 'von9yh08',
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || process.env.SANITY_DATASET || 'production',
  apiVersion: '2024-01-01',
  useCdn: false,
  token: process.env.SANITY_WRITE_TOKEN || process.env.SANITY_API_TOKEN,
})
const connectionString = process.env.STORAGE_DATABASE_URL || process.env.DATABASE_URL
if (apply && !connectionString) throw new Error('缺少 STORAGE_DATABASE_URL')

const DDL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT,
  password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'member',
  is_approved BOOLEAN NOT NULL DEFAULT FALSE, is_admin BOOLEAN NOT NULL DEFAULT FALSE,
  auth_version INTEGER NOT NULL DEFAULT 1, must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
  temporary_password_issued_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (lower(email));
CREATE TABLE IF NOT EXISTS donations (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, amount NUMERIC NOT NULL,
  type TEXT NOT NULL, note TEXT NOT NULL DEFAULT '',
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
  id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT, email TEXT, birthday DATE,
  group_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS group_reports (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, report_date TIMESTAMPTZ NOT NULL,
  group_id TEXT NOT NULL, group_name TEXT, submitted_by TEXT,
  reports JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS group_reports_group_date_idx ON group_reports (group_id, report_date DESC);
CREATE TABLE IF NOT EXISTS password_reset_requests (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(), used_at TIMESTAMPTZ, revoked_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS event_registrations (
  id TEXT PRIMARY KEY, event_id TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '',
  registered_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS event_registrations_event_email_idx
  ON event_registrations (event_id, lower(email));
CREATE TABLE IF NOT EXISTS page_views (
  id BIGSERIAL PRIMARY KEY, view_date DATE NOT NULL, page TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '', referer TEXT NOT NULL DEFAULT '',
  user_agent TEXT NOT NULL DEFAULT '', host TEXT NOT NULL DEFAULT '',
  ip TEXT NOT NULL DEFAULT '', country TEXT NOT NULL DEFAULT '',
  region TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS page_views_date_idx ON page_views (view_date);
`

async function fetchAll(type) {
  return sanity.fetch(`*[_type == $type]`, {type})
}

async function run() {
  const [users, donations, setlists, members, groupReports, resetRequests, registrations, pageViews, groups] =
    await Promise.all([
      fetchAll('userRegistration'),
      fetchAll('donation'),
      fetchAll('worshipSetlist'),
      fetchAll('member'),
      fetchAll('groupReport'),
      fetchAll('passwordResetRequest'),
      fetchAll('registration'),
      fetchAll('pageViewLog'),
      sanity.fetch(`*[_type == "group"]{_id, name}`),
    ])
  const groupName = new Map(groups.map((g) => [g._id, g.name]))
  console.log(
    `Sanity 筆數：users ${users.length}、donations ${donations.length}、setlists ${setlists.length}、` +
      `members ${members.length}、groupReports ${groupReports.length}、resetRequests ${resetRequests.length}、` +
      `registrations ${registrations.length}、pageViews ${pageViews.length}`
  )
  if (!apply) {
    console.log('Dry-run，未寫入 Neon。確認後執行：node scripts/migrate-to-neon.js --apply')
    return
  }

  const pool = new Pool({connectionString, ssl: {rejectUnauthorized: false}, max: 3})
  try {
    await pool.query(DDL)
    for (const u of users) {
      await pool.query(
        `INSERT INTO users (id, name, email, phone, password_hash, role, is_approved, is_admin,
           auth_version, must_change_password, temporary_password_issued_at, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, email=EXCLUDED.email, phone=EXCLUDED.phone,
           password_hash=EXCLUDED.password_hash, role=EXCLUDED.role, is_approved=EXCLUDED.is_approved,
           auth_version=EXCLUDED.auth_version, must_change_password=EXCLUDED.must_change_password,
           updated_at=EXCLUDED.updated_at`,
        [
          u._id, u.name || '', (u.email || '').trim().toLowerCase(), u.phone || null,
          u.password || '', u.role || 'member', u.isApproved === true, u.isAdmin === true,
          u.authVersion || 1, u.mustChangePassword === true,
          u.temporaryPasswordIssuedAt || null, u.createdAt || u._createdAt, u._updatedAt,
        ]
      )
    }
    for (const d of donations) {
      await pool.query(
        `INSERT INTO donations (id, name, amount, type, note, created_at)
         VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING`,
        [d._id, d.name || '', Number(d.amount) || 0, d.type || '', d.note || '', d.createdAt || d._createdAt]
      )
    }
    const userIds = new Set(users.map((u) => u._id))
    let skippedSetlists = 0
    for (const s of setlists) {
      const userId = s.userId || String(s._id).replace(/^worshipSetlist-/, '')
      if (!userIds.has(userId)) { skippedSetlists += 1; continue }
      await pool.query(
        `INSERT INTO worship_setlists (user_id, song_ids, favorite_ids, song_meta, updated_at)
         VALUES ($1,$2::jsonb,$3::jsonb,$4::jsonb,$5)
         ON CONFLICT (user_id) DO UPDATE SET song_ids=EXCLUDED.song_ids,
           favorite_ids=EXCLUDED.favorite_ids, song_meta=EXCLUDED.song_meta, updated_at=EXCLUDED.updated_at`,
        [userId, JSON.stringify(s.songIds || []), JSON.stringify(s.favoriteIds || []),
         JSON.stringify(s.songMeta || []), s.updatedAt || s._updatedAt]
      )
    }
    for (const m of members) {
      await pool.query(
        `INSERT INTO members (id, name, phone, email, birthday, group_ids, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8)
         ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, phone=EXCLUDED.phone,
           email=EXCLUDED.email, birthday=EXCLUDED.birthday, group_ids=EXCLUDED.group_ids,
           updated_at=EXCLUDED.updated_at`,
        [m._id, m.name || '', m.phone || null, m.email || null, m.birthday || null,
         JSON.stringify((m.groups || []).map((g) => g._ref).filter(Boolean)),
         m._createdAt, m._updatedAt]
      )
    }
    for (const r of groupReports) {
      const groupId = r.group?._ref || ''
      await pool.query(
        `INSERT INTO group_reports (id, title, report_date, group_id, group_name, submitted_by, reports, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8) ON CONFLICT (id) DO NOTHING`,
        [r._id, r.title || '', r.date || r._createdAt, groupId, groupName.get(groupId) || null,
         r.submittedBy?._ref || null, JSON.stringify(r.reports || []), r._createdAt]
      )
    }
    let skippedResets = 0
    for (const r of resetRequests) {
      const userId = r.user?._ref
      if (!userId || !userIds.has(userId)) { skippedResets += 1; continue }
      await pool.query(
        `INSERT INTO password_reset_requests (id, user_id, email, status, requested_at, used_at, revoked_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING`,
        [r._id, userId, r.email || '', r.status || 'pending',
         r.requestedAt || r._createdAt, r.usedAt || null, r.revokedAt || null]
      )
    }
    for (const r of registrations) {
      await pool.query(
        `INSERT INTO event_registrations (id, event_id, name, email, phone, note, registered_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING`,
        [r._id, r.event?._ref || '', r.name || '', r.email || '', r.phone || '',
         r.note || '', r.registeredAt || r._createdAt]
      )
    }
    // page_views 無自然鍵：僅在表為空時匯入，避免重跑重複
    const existingViews = await pool.query(`SELECT count(*)::int AS c FROM page_views`)
    if (existingViews.rows[0].c === 0) {
      for (const v of pageViews) {
        await pool.query(
          `INSERT INTO page_views (view_date, page, title, referer, user_agent, host, ip, country, region, city, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [v.date || String(v.createdAt || v._createdAt).slice(0, 10), v.page || '', v.title || '',
           v.referer || '', v.userAgent || '', v.host || '', v.ip || '', v.country || '',
           v.region || '', v.city || '', v.createdAt || v._createdAt]
        )
      }
    }
    const counts = {}
    for (const table of ['users', 'donations', 'worship_setlists', 'members', 'group_reports',
      'password_reset_requests', 'event_registrations', 'page_views']) {
      const result = await pool.query(`SELECT count(*)::int AS c FROM ${table}`)
      counts[table] = result.rows[0].c
    }
    console.log('Neon 筆數：', JSON.stringify(counts))
    if (skippedSetlists || skippedResets) {
      console.log(`略過（找不到對應會員）：setlists ${skippedSetlists}、resetRequests ${skippedResets}`)
    }
    console.log('搬移完成。部署新程式並驗證後，再執行 delete-sanity-sensitive.js。')
  } finally {
    await pool.end()
  }
}

run().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
