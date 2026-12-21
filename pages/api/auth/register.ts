// pages/api/auth/register.ts（Neon 版）
import { randomUUID } from 'crypto'
import { hash } from 'bcryptjs'
import type { NextApiRequest, NextApiResponse } from 'next'
import { ensureTables, query, queryOne } from '@/lib/db'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }
  const { name, email, phone, password } = req.body as {
    name?: string; email?: string; phone?: string; password?: string
  }
  if (!name || !email || !phone || !password) {
    return res.status(400).json({ error: '請填寫所有必填欄位（姓名、電子郵件、電話、密碼）' })
  }
  const normalizedEmail = email.trim().toLowerCase()
  if (password.length < 8) {
    return res.status(400).json({ error: '密碼長度至少需要 8 個字元' })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ error: '請輸入有效的電子郵件地址' })
  }
  try {
    await ensureTables()
    const existing = await queryOne(`SELECT id FROM users WHERE lower(email) = $1`, [normalizedEmail])
    if (existing) {
      return res.status(409).json({ error: '該電子郵件已被註冊，請直接登入或使用其他電子郵件' })
    }
    const hashed = await hash(password, 12)
    const id = `userRegistration.${randomUUID()}`
    const rows = await query<{ id: string; created_at: string }>(
      `INSERT INTO users (id, name, email, phone, password_hash, is_approved, role, auth_version)
       VALUES ($1, $2, $3, $4, $5, FALSE, 'member', 1) RETURNING id, created_at`,
      [id, name, normalizedEmail, phone, hashed]
    )
    return res.status(201).json({
      _id: rows[0].id,
      _type: 'userRegistration',
      name,
      email: normalizedEmail,
      phone,
      isApproved: false,
      role: 'member',
      authVersion: 1,
      createdAt: new Date(rows[0].created_at).toISOString(),
      message: '註冊成功！請等待管理員審核。',
    })
  } catch (err) {
    console.error('建立新用戶錯誤：', err)
    return res.status(500).json({ error: '註冊過程中發生錯誤，請稍後再試' })
  }
}
