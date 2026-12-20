import type {NextApiRequest, NextApiResponse} from 'next'
import {createClient} from '@sanity/client'
import {getMemberApiAccess} from '@/lib/member-access'

const client = createClient({
  projectId: process.env.SANITY_PROJECT_ID || process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.SANITY_DATASET || process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
  apiVersion: '2024-06-01',
  useCdn: false,
  token: process.env.SANITY_API_TOKEN || process.env.SANITY_WRITE_TOKEN,
})

const MAX_SONGS = 200

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const auth = await getMemberApiAccess(req, res, 'worshipSongs')
  if (auth.status !== 200 || !auth.session?.user?.id) {
    return res.status(auth.status).json({error: 'unauthorized'})
  }

  const userId = auth.session.user.id
  const docId = `worshipSetlist-${userId}`

  if (req.method === 'GET') {
    const doc = await client.fetch<{songIds?: string[]; favoriteIds?: string[]; songMeta?: unknown[]} | null>(
      `*[_type == "worshipSetlist" && _id == $docId][0]{songIds, favoriteIds, songMeta}`,
      {docId}
    )
    return res.status(200).json({
      songIds: Array.isArray(doc?.songIds) ? doc.songIds : [],
      favoriteIds: Array.isArray(doc?.favoriteIds) ? doc.favoriteIds : [],
      songMeta: Array.isArray(doc?.songMeta) ? doc.songMeta : [],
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
    const existing = await client.fetch<{songIds?: string[]; favoriteIds?: string[]; songMeta?: unknown[]} | null>(
      `*[_type == "worshipSetlist" && _id == $docId][0]{songIds, favoriteIds, songMeta}`,
      {docId}
    )
    const songIds = Array.from(
      new Set(valid(body.songIds) ? body.songIds : existing?.songIds || [])
    )
    const favoriteIds = Array.from(
      new Set(valid(body.favoriteIds) ? body.favoriteIds : existing?.favoriteIds || [])
    )
    const songMeta = validMeta(body.songMeta) ? (body.songMeta as unknown[]) : existing?.songMeta || []
    await client.createOrReplace({
      _id: docId,
      _type: 'worshipSetlist',
      userId,
      songIds,
      favoriteIds,
      songMeta,
      updatedAt: new Date().toISOString(),
    })
    return res.status(200).json({songIds, favoriteIds, songMeta})
  }

  res.setHeader('Allow', 'GET, PUT')
  return res.status(405).json({error: 'method not allowed'})
}
