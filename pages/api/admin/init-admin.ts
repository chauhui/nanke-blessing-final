// pages/api/admin/init-admin.ts（Neon 版，僅開發環境）
import { hash } from 'bcryptjs';
import { randomUUID } from 'crypto';
import type { NextApiRequest, NextApiResponse } from 'next';
import { ensureTables, query, queryOne } from '@/lib/db';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (process.env.NODE_ENV !== 'development') {
    return res.status(403).json({ success: false, error: '此端點僅在開發環境下可用' });
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }
  const { email, password, name } = req.body;
  if (!email || !password || !name) {
    return res.status(400).json({ success: false, error: '請提供電子郵件、密碼和名稱' });
  }
  try {
    await ensureTables();
    const existingAdmin = await queryOne<{ email: string }>(
      `SELECT email FROM users WHERE is_admin = TRUE LIMIT 1`
    );
    if (existingAdmin) {
      return res.status(400).json({ success: false, error: '管理員帳戶已存在', adminEmail: existingAdmin.email });
    }
    const existingUser = await queryOne(
      `SELECT id FROM users WHERE lower(email) = lower($1)`, [email]
    );
    if (existingUser) {
      return res.status(400).json({ success: false, error: '該電子郵件已被使用' });
    }
    const hashedPassword = await hash(password, 12);
    await query(
      `INSERT INTO users (id, name, email, password_hash, is_approved, is_admin, role, auth_version)
       VALUES ($1, $2, $3, $4, TRUE, TRUE, 'admin', 1)`,
      [`userRegistration.${randomUUID()}`, name, String(email).trim().toLowerCase(), hashedPassword]
    );
    res.status(201).json({
      success: true, message: '管理員帳戶創建成功',
      user: { email, name, isAdmin: true, isApproved: true },
    });
  } catch (err: unknown) {
    console.error('創建管理員錯誤:', err);
    const details = err instanceof Error ? err.message : String(err);
    res.status(500).json({
      success: false, error: '創建管理員帳戶時出錯',
      ...(process.env.NODE_ENV === 'development' && { details }),
    });
  }
}
