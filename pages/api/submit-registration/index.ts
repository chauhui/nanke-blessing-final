// pages/api/submit-registration/index.ts（Neon 版）
import { randomUUID } from 'crypto';
import type { NextApiRequest, NextApiResponse } from 'next';
import { ensureTables, query, queryOne } from '@/lib/db';

const setCorsHeaders = (res: NextApiResponse, req: NextApiRequest) => {
  const allowedOrigins = [
    'https://nanke-blessing.vercel.app',
    'http://localhost:3000',
    ...(process.env.NODE_ENV === 'development' ? ['*'] : [])
  ];
  const origin = req.headers.origin || '';
  if (allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
};

interface RegistrationRequest { eventId: string; name: string; email: string; phone?: string; note?: string }
interface RegistrationResponse { success: boolean; message: string; registrationId?: string; error?: string; stack?: string }

const registrationHandler = async (req: NextApiRequest, res: NextApiResponse<RegistrationResponse>) => {
  try {
    setCorsHeaders(res, req);
    if (req.method === 'OPTIONS') { res.status(200).end(); return; }
    if (req.method !== 'POST') {
      res.setHeader('Allow', ['POST']);
      res.status(405).json({ success: false, message: `Method ${req.method} Not Allowed`, error: 'Method not allowed' });
      return;
    }
    const { eventId, name, email, phone = '', note = '' } = req.body as RegistrationRequest;
    if (!eventId || !name || !email) {
      res.status(400).json({
        success: false, message: 'Missing required fields',
        error: 'Missing required fields: ' + ['eventId', 'name', 'email'].filter(f => !(req.body as any)[f]).join(', ')
      });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ success: false, message: 'Invalid email format', error: 'The provided email address is not valid' });
      return;
    }
    await ensureTables();
    const existing = await queryOne<{ id: string }>(
      `SELECT id FROM event_registrations WHERE event_id = $1 AND lower(email) = lower($2)`,
      [eventId, email]
    );
    if (existing) {
      res.status(409).json({
        success: false, message: 'You have already registered for this event',
        registrationId: existing.id, error: 'Duplicate registration detected'
      });
      return;
    }
    const id = `registration.${randomUUID()}`;
    await query(
      `INSERT INTO event_registrations (id, event_id, name, email, phone, note)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, eventId, name, email, phone, note]
    );
    res.status(201).json({ success: true, message: 'Registration successful', registrationId: id });
  } catch (err: any) {
    console.error('Unexpected error in registration handler:', err);
    res.status(500).json({
      success: false, message: '處理請求時發生錯誤',
      error: err.message || 'An unexpected error occurred',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
  }
};

export default registrationHandler;
