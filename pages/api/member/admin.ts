// pages/api/member/admin.ts
// 網站內管理 API（敏感資料遷移 Neon 後的管理介面）
// 權限：僅限 elder 角色或 users.is_admin = true，其餘 403。
// GET  -> { users, members, donations, groupReports, groups }
// POST -> { action, ... } actions:
//   approveUser / rejectUser(confirm:true) / setRole / setApproved / deleteUser
//   upsertMember / deleteMember / deleteDonation
import type { NextApiRequest, NextApiResponse } from 'next'
import { randomUUID } from 'crypto'
import { createClient } from '@sanity/client'
import { getMemberApiAccess } from '@/lib/member-access'
import { ensureTables, query, queryOne } from '@/lib/db'
import { MEMBER_ROLES } from '@/lib/member-roles'

const sanity = createClient({
  projectId: process.env.SANITY_PROJECT_ID || process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.SANITY_DATASET || process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
  apiVersion: '2024-06-01',
  useCdn: false,
  token:
    process.env.SANITY_READ_TOKEN ||
    process.env.SANITY_API_TOKEN ||
    process.env.SANITY_WRITE_TOKEN,
})

type AdminUser = {
  id: string
  name: string
  email: string
  phone: string | null
  role: string
  is_approved: boolean
  is_admin: boolean
  must_change_password: boolean
  created_at: string
}

const str = (value: unknown, max = 200): string =>
  typeof value === 'string' ? value.trim().slice(0, max) : ''

async function requireAdmin(req: NextApiRequest, res: NextApiResponse) {
  const auth = await getMemberApiAccess(req, res)
  if (auth.status !== 200 || !auth.session?.user?.id) {
    return { ok: false as const, status: auth.status, userId: '' }
  }
  const userId = auth.session.user.id
  await ensureTables()
  const me = await queryOne<{ is_admin: boolean }>(
    `SELECT is_admin FROM users WHERE id = $1`,
    [userId]
  )
  if (auth.access?.role !== 'elder' && me?.is_admin !== true) {
    return { ok: false as const, status: 403 as const, userId }
  }
  return { ok: true as const, status: 200 as const, userId }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const admin = await requireAdmin(req, res)
  if (!admin.ok) {
    return res
      .status(admin.status)
      .json({ message: admin.status === 401 ? 'Unauthorized' : '權限不足，僅限長老或管理員' })
  }

  try {
    if (req.method === 'GET') {
      const [users, members, donations, groupReports, groups] = await Promise.all([
        query<AdminUser>(
          `SELECT id, name, email, phone, role, is_approved, is_admin,
                  must_change_password, created_at
           FROM users
           ORDER BY is_approved ASC, created_at DESC`
        ),
        query(
          `SELECT id, name, phone, email, birthday, group_ids
           FROM members ORDER BY name`
        ),
        query(
          `SELECT id, name, amount, type, note, created_at
           FROM donations ORDER BY created_at DESC LIMIT 200`
        ),
        query(
          `SELECT id, title, report_date, group_id, group_name, submitted_by, reports
           FROM group_reports ORDER BY report_date DESC LIMIT 100`
        ),
        sanity
          .fetch<Array<{ _id: string; name: string }>>(
            `*[_type == "group"] | order(name asc) { _id, name }`
          )
          .catch(() => [] as Array<{ _id: string; name: string }>),
      ])
      // submitted_by 是 user id，補上姓名方便顯示
      const nameById = new Map(users.map((u) => [u.id, u.name]))
      return res.status(200).json({
        users,
        members,
        donations,
        groupReports: groupReports.map((report: any) => ({
          ...report,
          submittedByName: nameById.get(report.submitted_by) || report.submitted_by || '',
        })),
        groups,
      })
    }

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST')
      return res.status(405).json({ message: 'Method not allowed' })
    }

    const body = (req.body || {}) as Record<string, unknown>
    const action = str(body.action, 50)
    const id = str(body.id, 200)

    switch (action) {
      case 'approveUser': {
        if (!id) return res.status(400).json({ message: '缺少使用者 id' })
        const rows = await query(
          `UPDATE users SET is_approved = TRUE, updated_at = now() WHERE id = $1 RETURNING id`,
          [id]
        )
        if (rows.length === 0) return res.status(404).json({ message: '找不到使用者' })
        return res.status(200).json({ ok: true })
      }
      case 'rejectUser': {
        if (!id) return res.status(400).json({ message: '缺少使用者 id' })
        if (body.confirm !== true) return res.status(400).json({ message: '拒絕並刪除需 confirm: true' })
        if (id === admin.userId) return res.status(400).json({ message: '不可刪除自己' })
        const rows = await query(
          `DELETE FROM users WHERE id = $1 AND is_approved = FALSE RETURNING id`,
          [id]
        )
        if (rows.length === 0) return res.status(404).json({ message: '找不到未核准使用者' })
        return res.status(200).json({ ok: true })
      }
      case 'setRole': {
        const role = str(body.role, 30)
        if (!id || !(MEMBER_ROLES as readonly string[]).includes(role)) {
          return res.status(400).json({ message: '角色不正確' })
        }
        const rows = await query(
          `UPDATE users SET role = $2, updated_at = now() WHERE id = $1 RETURNING id`,
          [id, role]
        )
        if (rows.length === 0) return res.status(404).json({ message: '找不到使用者' })
        return res.status(200).json({ ok: true })
      }
      case 'setApproved': {
        if (!id || typeof body.approved !== 'boolean') {
          return res.status(400).json({ message: '參數不正確' })
        }
        if (id === admin.userId && body.approved === false) {
          return res.status(400).json({ message: '不可停用自己' })
        }
        const rows = await query(
          `UPDATE users SET is_approved = $2, auth_version = auth_version + 1, updated_at = now()
           WHERE id = $1 RETURNING id`,
          [id, body.approved]
        )
        if (rows.length === 0) return res.status(404).json({ message: '找不到使用者' })
        return res.status(200).json({ ok: true })
      }
      case 'deleteUser': {
        if (!id) return res.status(400).json({ message: '缺少使用者 id' })
        if (body.confirm !== true) return res.status(400).json({ message: '刪除需 confirm: true' })
        if (id === admin.userId) return res.status(400).json({ message: '不可刪除自己' })
        const rows = await query(`DELETE FROM users WHERE id = $1 RETURNING id`, [id])
        if (rows.length === 0) return res.status(404).json({ message: '找不到使用者' })
        return res.status(200).json({ ok: true })
      }
      case 'upsertMember': {
        const name = str(body.name, 100)
        if (!name) return res.status(400).json({ message: '姓名必填' })
        const phone = str(body.phone, 50) || null
        const email = str(body.email, 200) || null
        if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
          return res.status(400).json({ message: 'email 格式不正確' })
        }
        const birthdayRaw = str(body.birthday, 20)
        const birthday = /^\d{4}-\d{2}-\d{2}$/.test(birthdayRaw) ? birthdayRaw : null
        const groupIds = Array.isArray(body.groupIds)
          ? body.groupIds.filter((g): g is string => typeof g === 'string').slice(0, 50)
          : []
        const memberId = id || `member.${randomUUID()}`
        await query(
          `INSERT INTO members (id, name, phone, email, birthday, group_ids)
           VALUES ($1, $2, $3, $4, $5, $6::jsonb)
           ON CONFLICT (id) DO UPDATE SET
             name = EXCLUDED.name, phone = EXCLUDED.phone, email = EXCLUDED.email,
             birthday = EXCLUDED.birthday, group_ids = EXCLUDED.group_ids,
             updated_at = now()`,
          [memberId, name, phone, email, birthday, JSON.stringify(groupIds)]
        )
        return res.status(200).json({ ok: true, id: memberId })
      }
      case 'deleteMember': {
        if (!id) return res.status(400).json({ message: '缺少組員 id' })
        if (body.confirm !== true) return res.status(400).json({ message: '刪除需 confirm: true' })
        const rows = await query(`DELETE FROM members WHERE id = $1 RETURNING id`, [id])
        if (rows.length === 0) return res.status(404).json({ message: '找不到組員' })
        return res.status(200).json({ ok: true })
      }
      case 'deleteDonation': {
        if (!id) return res.status(400).json({ message: '缺少奉獻 id' })
        if (body.confirm !== true) return res.status(400).json({ message: '刪除需 confirm: true' })
        const rows = await query(`DELETE FROM donations WHERE id = $1 RETURNING id`, [id])
        if (rows.length === 0) return res.status(404).json({ message: '找不到奉獻紀錄' })
        return res.status(200).json({ ok: true })
      }
      default:
        return res.status(400).json({ message: `不支援的 action：${action}` })
    }
  } catch (error) {
    console.error('admin api failed:', error)
    return res.status(500).json({ message: 'Internal server error' })
  }
}
