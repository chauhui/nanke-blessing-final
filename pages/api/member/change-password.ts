// pages/api/member/change-password.ts（Neon 版）
import type { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { compare, hash } from 'bcryptjs'
import { authOptions } from '@/lib/auth-options'
import rateLimit from '@/lib/rate-limit'
import { ensureTables, query, queryOne } from '@/lib/db'

const limiter = rateLimit({interval: 15 * 60 * 1000, uniqueTokenPerInterval: 500})
function checkRateLimit(res: NextApiResponse, token: string) {
  return new Promise<void>((resolve, reject) => limiter.check(res, 10, token, (error) => error ? reject(error) : resolve()))
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({error: 'Method not allowed'})
  const session = await getServerSession(req, res, authOptions)
  if (!session?.user?.id) return res.status(401).json({error: '請重新登入'})
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  if (password.length < 8) return res.status(400).json({error: '密碼長度至少需要 8 個字元'})
  try {
    await checkRateLimit(res, `change-password:${session.user.id}`)
  } catch {
    return res.status(429).json({error: '嘗試次數過多，請稍後再試'})
  }
  try {
    await ensureTables()
    const user = await queryOne<{
      id: string; password_hash: string; is_approved: boolean
      must_change_password: boolean | null; auth_version: number | null
    }>(
      `SELECT id, password_hash, is_approved, must_change_password, auth_version
         FROM users WHERE id = $1`, [session.user.id]
    )
    if (!user || user.is_approved !== true) return res.status(403).json({error: '帳號無法使用'})
    if (!user.must_change_password) return res.status(400).json({error: '此帳號目前不需要重設密碼'})
    if ((user.auth_version || 1) !== (session.user.authVersion || 1)) return res.status(401).json({error: '登入狀態已失效，請重新登入'})
    if (await compare(password, user.password_hash)) return res.status(400).json({error: '新密碼不可與臨時密碼相同'})
    const passwordHash = await hash(password, 12)
    await query(
      `UPDATE users SET password_hash = $1, must_change_password = FALSE,
         auth_version = $2, temporary_password_issued_at = NULL, updated_at = now()
       WHERE id = $3`,
      [passwordHash, (user.auth_version || 1) + 1, user.id]
    )
    return res.status(200).json({message: '密碼已更新，請重新登入'})
  } catch (error) {
    console.error('Temporary password replacement failed:', error)
    return res.status(500).json({error: '密碼更新失敗，請稍後再試'})
  }
}
