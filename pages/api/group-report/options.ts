// pages/api/group-report/options.ts（新增：小組清單查 Sanity 公開資料，組員名單查 Neon）
// GET /api/group-report/options            -> { groups: [{_id, name}] }
// GET /api/group-report/options?groupId=X  -> { members: [{_id, name}] }
import type { NextApiRequest, NextApiResponse } from 'next'
import { createClient } from '@sanity/client'
import { getMemberApiAccess } from '@/lib/member-access'
import { ensureTables, query } from '@/lib/db'

const client = createClient({
  projectId: process.env.SANITY_PROJECT_ID || process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.SANITY_DATASET || process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
  apiVersion: '2024-06-01',
  useCdn: false,
  token: process.env.SANITY_READ_TOKEN || process.env.SANITY_API_TOKEN || process.env.SANITY_WRITE_TOKEN,
})

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ message: 'Method not allowed' })
  const authorization = await getMemberApiAccess(req, res, 'groupReport')
  if (authorization.status !== 200) {
    return res.status(authorization.status).json({ message: authorization.status === 401 ? 'Unauthorized' : '權限不足' })
  }
  try {
    const groupId = typeof req.query.groupId === 'string' ? req.query.groupId : ''
    if (groupId) {
      await ensureTables()
      const rows = await query<{ id: string; name: string }>(
        `SELECT id, name FROM members WHERE group_ids @> $1::jsonb ORDER BY name`,
        [JSON.stringify([groupId])]
      )
      return res.status(200).json({ members: rows.map((r) => ({ _id: r.id, name: r.name })) })
    }
    const groups = await client.fetch(`*[_type == "group"]{ _id, name }`)
    return res.status(200).json({ groups })
  } catch (error) {
    console.error('group-report options failed:', error)
    return res.status(500).json({ message: 'Internal server error' })
  }
}
