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

const KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
const FLOW_TAGS = ['開場歡呼', '尊崇敬拜', '回應奉獻', '差遣祝福']

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'PATCH') {
    res.setHeader('Allow', 'PATCH')
    return res.status(405).json({error: 'method not allowed'})
  }
  const auth = await getMemberApiAccess(req, res, 'worshipSongs')
  if (auth.status !== 200 || !auth.session?.user?.id) {
    return res.status(auth.status).json({error: 'unauthorized'})
  }

  const {songId, album, musicalKey, tempoBpm, flowTags} = req.body as {
    songId?: unknown
    album?: unknown
    musicalKey?: unknown
    tempoBpm?: unknown
    flowTags?: unknown
  }
  if (typeof songId !== 'string' || !songId.startsWith('worshipSong-')) {
    return res.status(400).json({error: 'invalid songId'})
  }
  if (album !== undefined && (typeof album !== 'string' || album.length > 100)) {
    return res.status(400).json({error: 'invalid album'})
  }
  if (
    musicalKey !== undefined &&
    musicalKey !== null &&
    (typeof musicalKey !== 'string' || !KEYS.includes(musicalKey))
  ) {
    return res.status(400).json({error: 'invalid musicalKey'})
  }
  if (
    tempoBpm !== undefined &&
    tempoBpm !== null &&
    (typeof tempoBpm !== 'number' || tempoBpm < 30 || tempoBpm > 240)
  ) {
    return res.status(400).json({error: 'invalid tempoBpm'})
  }
  if (
    flowTags !== undefined &&
    (!Array.isArray(flowTags) || flowTags.some((tag) => !FLOW_TAGS.includes(tag as string)))
  ) {
    return res.status(400).json({error: 'invalid flowTags'})
  }

  const exists = await client.fetch<string | null>(
    `*[_type == "worshipSong" && _id == $songId][0]._id`,
    {songId}
  )
  if (!exists) return res.status(404).json({error: 'song not found'})

  const set: Record<string, unknown> = {}
  const unset: string[] = []
  if (album !== undefined) {
    if ((album as string).trim()) set.album = (album as string).trim()
    else unset.push('album')
  }
  if (musicalKey !== undefined) {
    if (musicalKey) set.musicalKey = musicalKey
    else unset.push('musicalKey')
  }
  if (tempoBpm !== undefined) {
    if (tempoBpm) set.tempoBpm = tempoBpm
    else unset.push('tempoBpm')
  }
  if (flowTags !== undefined) set.flowTags = flowTags

  let patch = client.patch(songId)
  if (Object.keys(set).length > 0) patch = patch.set(set)
  if (unset.length > 0) patch = patch.unset(unset)
  await patch.commit()
  return res.status(200).json({ok: true})
}
