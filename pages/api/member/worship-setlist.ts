import type {NextApiRequest, NextApiResponse} from 'next'
import {getMemberApiAccess} from '@/lib/member-access'
import {ensureTables, query, queryOne} from '@/lib/db'

const MAX_SONGS = 200

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const auth = await getMemberApiAccess(req, res, 'worshipSongs')
  if (auth.status !== 200 || !auth.session?.user?.id) {
    return res.status(auth.status).json({error: 'unauthorized'})
  }

  const userId = auth.session.user.id
  await ensureTables()

  if (req.method === 'GET') {
    const doc = await queryOne<{song_ids: string[]; favorite_ids: string[]; song_meta: unknown[]}>(
      `SELECT song_ids, favorite_ids, song_meta FROM worship_setlists WHERE user_id = $1`,
      [userId]
    )
    return res.status(200).json({
      songIds: Array.isArray(doc?.song_ids) ? doc.song_ids : [],
      favoriteIds: Array.isArray(doc?.favorite_ids) ? doc.favorite_ids : [],
      songMeta: Array.isArray(doc?.song_meta) ? doc.song_meta : [],
    })
  }

  if (req.method === 'PUT') {
    const body = req.body as {songIds?: unknown; favoriteIds?: unknown; songMeta?: unknown}
    const valid = (value: unknown): value is string[] =>
      Array.isArray(value) &&
      value.length <= MAX_SONGS &&
      value.every((id) => typeof id === 'string' && id.length > 0 && id.length <= 200)
    const validMeta = (value: unknown): boolean =>
      Array.isArray(value) &&
      value.length <= 500 &&
      value.every((item) => {
        const meta = item as {songId?: unknown; musicalKey?: unknown; tempoBpm?: unknown}
        return (
          typeof meta?.songId === 'string' &&
          (meta.musicalKey === undefined ||
            ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'].includes(
              meta.musicalKey as string
            )) &&
          (meta.tempoBpm === undefined ||
            (typeof meta.tempoBpm === 'number' && meta.tempoBpm >= 30 && meta.tempoBpm <= 240))
        )
      })
    if (
      (body.songIds !== undefined && !valid(body.songIds)) ||
      (body.favoriteIds !== undefined && !valid(body.favoriteIds)) ||
      (body.songMeta !== undefined && !validMeta(body.songMeta)) ||
      (body.songIds === undefined && body.favoriteIds === undefined && body.songMeta === undefined)
    ) {
      return res.status(400).json({error: 'invalid payload'})
    }
    const existing = await queryOne<{song_ids: string[]; favorite_ids: string[]; song_meta: unknown[]}>(
      `SELECT song_ids, favorite_ids, song_meta FROM worship_setlists WHERE user_id = $1`,
      [userId]
    )
    const songIds = Array.from(
      new Set(valid(body.songIds) ? body.songIds : existing?.song_ids || [])
    )
    const favoriteIds = Array.from(
      new Set(valid(body.favoriteIds) ? body.favoriteIds : existing?.favorite_ids || [])
    )
    const songMeta = validMeta(body.songMeta) ? (body.songMeta as unknown[]) : existing?.song_meta || []
    await query(
      `INSERT INTO worship_setlists (user_id, song_ids, favorite_ids, song_meta, updated_at)
       VALUES ($1, $2::jsonb, $3::jsonb, $4::jsonb, now())
       ON CONFLICT (user_id) DO UPDATE SET
         song_ids = EXCLUDED.song_ids, favorite_ids = EXCLUDED.favorite_ids,
         song_meta = EXCLUDED.song_meta, updated_at = now()`,
      [userId, JSON.stringify(songIds), JSON.stringify(favoriteIds), JSON.stringify(songMeta)]
    )
    return res.status(200).json({songIds, favoriteIds, songMeta})
  }

  res.setHeader('Allow', 'GET, PUT')
  return res.status(405).json({error: 'method not allowed'})
}
