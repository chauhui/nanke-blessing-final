// pages/api/auth/forgot-password.ts（Neon 版）
import type { NextApiRequest, NextApiResponse } from 'next'
import { randomUUID } from 'crypto'
import rateLimit from '@/lib/rate-limit'
import { ensureTables, query, queryOne } from '@/lib/db'

const limiter = rateLimit({ interval: 15 * 60 * 1000, uniqueTokenPerInterval: 500 })
const genericMessage = '申請已送出。管理員確認身分後，會透過電話、LINE 或其他約定方式提供一次性臨時密碼。'

function checkRateLimit(res: NextApiResponse, token: string) {
  return new Promise<void>((resolve, reject) => limiter.check(res, 5, token, (error) => error ? reject(error) : resolve()))
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  if (!email) return res.status(400).json({ error: '請輸入電子郵件' })
  const forwardedFor = req.headers['x-forwarded-for']
  const ip = (Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor?.split(',')[0]) || req.socket.remoteAddress || 'unknown'
  try {
    await checkRateLimit(res, `forgot-password:${ip}:${email}`)
  } catch {
    return res.status(429).json({ error: '申請次數過多，請稍後再試' })
  }
  try {
    await ensureTables()
    const user = await queryOne<{ id: string; email: string }>(
      `SELECT id, email FROM users WHERE lower(email) = $1 LIMIT 1`, [email]
    )
    if (!user) return res.status(200).json({ message: genericMessage })
    const active = await queryOne(
      `SELECT id FROM password_reset_requests
        WHERE user_id = $1 AND used_at IS NULL AND revoked_at IS NULL LIMIT 1`, [user.id]
    )
    if (!active) {
      await query(
        `INSERT INTO password_reset_requests (id, user_id, email, status)
         VALUES ($1, $2, $3, 'pending')`,
        [`passwordResetRequest.${randomUUID()}`, user.id, user.email]
      )
    }
    return res.status(200).json({ message: genericMessage })
  } catch (error) {
    console.error('Password reset request failed:', error)
    return res.status(200).json({ message: genericMessage })
  }
}
