// pages/api/donation.ts（Neon 版）
import type { NextApiRequest, NextApiResponse } from 'next';
import { randomUUID } from 'crypto';
import { ensureTables, query } from '@/lib/db';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }
  try {
    const { amount, name, type, note } = req.body;
    if (!amount || !name || !type) {
      return res.status(400).json({ message: '缺少必要欄位' });
    }
    await ensureTables();
    const id = `donation.${randomUUID()}`;
    const rows = await query<{ created_at: string }>(
      `INSERT INTO donations (id, name, amount, type, note)
       VALUES ($1, $2, $3, $4, $5) RETURNING created_at`,
      [id, name, Number(amount), type, note || '']
    );
    return res.status(200).json({
      success: true,
      doc: {
        _id: id, _type: 'donation', amount: Number(amount), name, type,
        note: note || '', createdAt: new Date(rows[0].created_at).toISOString(),
      },
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Server Error' });
  }
}
