// pages/api/group-report/submit.ts（Neon 版；group 名稱仍查 Sanity 公開資料）
import type { NextApiRequest, NextApiResponse } from 'next';
import { randomUUID } from 'crypto';
import { createClient } from '@sanity/client';
import { getMemberApiAccess } from '@/lib/member-access';
import { ensureTables, query, queryOne } from '@/lib/db';

const client = createClient({
  projectId: process.env.SANITY_PROJECT_ID!,
  dataset: process.env.SANITY_DATASET || 'production',
  token: process.env.SANITY_READ_TOKEN || process.env.SANITY_API_TOKEN || process.env.SANITY_WRITE_TOKEN,
  useCdn: false,
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }
  const authorization = await getMemberApiAccess(req, res, 'groupReport');
  if (authorization.status !== 200) {
    return res.status(authorization.status).json({ message: authorization.status === 401 ? 'Unauthorized' : '權限不足' });
  }
  const { session } = authorization;
  try {
    const { date, groupId, reports } = req.body as {
      date: string; groupId: string;
      reports: Array<{
        member: string; identity: string; devotion: boolean; cellGroup: boolean;
        sundayService: boolean; prayerMeeting: boolean; happinessGroup: boolean;
        oikos: string; discipleship: string; note: string;
      }>;
    };
    if (!date || !groupId || !Array.isArray(reports)) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    await ensureTables();
    const foundGroup = await client.fetch(
      '*[_type == "group" && _id == $id]{ _id, name }', { id: groupId }
    );
    if (foundGroup.length === 0) {
      return res.status(400).json({ message: `Sanity 裡找不到 group id="${groupId}"` });
    }
    const groupName: string = (foundGroup[0] as any).name || '未命名小組';
    for (const r of reports) {
      const foundMember = await queryOne(`SELECT id FROM members WHERE id = $1`, [r.member]);
      if (!foundMember) {
        return res.status(400).json({ message: `找不到 member id="${r.member}"` });
      }
    }
    const sanitizedReports = reports.map((r) => ({
      _type: 'memberReport',
      member: { _type: 'reference', _ref: r.member },
      identity: r.identity || 'member',
      devotion: Boolean(r.devotion),
      cellGroup: Boolean(r.cellGroup),
      sundayService: Boolean(r.sundayService),
      prayerMeeting: Boolean(r.prayerMeeting),
      happinessGroup: Boolean(r.happinessGroup),
      ...(r.oikos ? { oikos: r.oikos } : {}),
      discipleship: r.discipleship || '',
      note: r.note || '',
    }));
    const id = `groupReport.${randomUUID()}`;
    const title = `${groupName} - ${new Date(date).toLocaleDateString()}`;
    await query(
      `INSERT INTO group_reports (id, title, report_date, group_id, group_name, submitted_by, reports)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
      [id, title, new Date(date).toISOString(), groupId, groupName,
       session.user.id, JSON.stringify(sanitizedReports)]
    );
    return res.status(200).json({ success: true, id });
  } catch (error: any) {
    console.error('提交回報時內部錯誤:', error);
    return res.status(500).json({
      message: 'Internal server error',
      error: error.message || 'Unknown error',
    });
  }
}
