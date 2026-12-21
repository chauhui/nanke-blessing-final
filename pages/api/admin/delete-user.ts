// pages/api/admin/delete-user.ts（Neon 版，僅開發環境）
import type { NextApiRequest, NextApiResponse } from 'next';
import { ensureTables, query, queryOne } from '@/lib/db';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (process.env.NODE_ENV !== 'development') {
    return res.status(403).json({ success: false, error: '此端點僅在開發環境下可用' });
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ success: false, error: '請提供要刪除的用戶電子郵件' });
  }
  try {
    await ensureTables();
    const user = await queryOne<{ id: string }>(
      `SELECT id FROM users WHERE lower(email) = lower($1)`, [email]
    );
    if (!user) {
      return res.status(404).json({ success: false, error: '找不到指定的用戶', email });
    }
    await query(`DELETE FROM users WHERE id = $1`, [user.id]);
    res.status(200).json({ success: true, message: '用戶已成功刪除', userId: user.id });
  } catch (error: any) {
    console.error('刪除用戶時出錯:', error);
    res.status(500).json({ success: false, error: '刪除用戶時出錯', details: error.message });
  }
}
