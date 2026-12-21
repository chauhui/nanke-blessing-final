// pages/api/track-view.ts
import type { NextApiRequest, NextApiResponse } from 'next'
import { createClient } from '@sanity/client'
import rateLimit from '@/lib/rate-limit'
import { ensureTables, query } from '@/lib/db'

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
  apiVersion: '2024-01-01',
  token: process.env.SANITY_WRITE_TOKEN, // 需有寫入權限
  useCdn: false,
})
const limiter = rateLimit({ interval: 5 * 60 * 1000, uniqueTokenPerInterval: 5000 })

function getIp(req: NextApiRequest) {
  const realIp = req.headers['x-real-ip']
  if (typeof realIp === 'string' && realIp.trim()) return realIp.trim()
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.trim()) return forwarded.split(',')[0].trim()
  return req.socket.remoteAddress || ''
}

// 輔助函式：解碼中文內容，避免亂碼
function safeDecode(str: string | undefined): string {
  if (!str) return ''
  try {
    return decodeURIComponent(str)
  } catch (e) {
    return str
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ message: 'Method Not Allowed' })
    return
  }

  try {
    const ip = getIp(req)
    await new Promise<void>((resolve, reject) => {
      limiter.check(res, 30, `track-view:${ip}`, (error) => error ? reject(error) : resolve())
    })

    const uaHeader = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : ''
    // 機器人/工具造訪直接略過不寫入，減少垃圾資料（與管理頁統計判定一致）
    const BOT_UA = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|pingdom|uptimerobot|monitor|curl|wget|python-requests|axios|node-fetch|go-http|java|okhttp|scrapy|selenium|puppeteer|playwright|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegram|discordbot|preview/i
    if (!uaHeader.trim() || BOT_UA.test(uaHeader)) {
      res.status(200).json({ ok: true, skipped: true })
      return
    }

    const { page = '', referrer = '', referer = '', userAgent = '', site = '', title = '' } = (req.body || {}) as {
      page?: string
      referrer?: string
      referer?: string
      userAgent?: string
      site?: string
      title?: string
    }

    if (typeof userAgent === 'string' && userAgent.trim() && BOT_UA.test(userAgent)) {
      res.status(200).json({ ok: true, skipped: true })
      return
    }

    const cleanPage = typeof page === 'string' && page.startsWith('/') ? page.slice(0, 300) : ''
    if (!cleanPage) {
      res.status(400).json({ ok: false, message: 'invalid page' })
      return
    }

    // === 重點修改：抓取更詳細的地理位置資訊 ===
    // 國家代碼 (例如 TW, US)
    const countryCode = (req.headers['x-vercel-ip-country'] as string) || '未知'
    
    // 城市名稱 (例如 Taipei, Kaohsiung) - 記得要解碼
    const cityRaw = (req.headers['x-vercel-ip-city'] as string) || ''
    const city = safeDecode(cityRaw)

    // 地區/省份代碼 (例如 TPE)
    const regionRaw = (req.headers['x-vercel-ip-country-region'] as string) || ''
    const region = safeDecode(regionRaw)
    // ===========================================

    const ua = uaHeader.slice(0, 500)
    const host =
      (req.headers['x-forwarded-host'] as string)?.toLowerCase() ||
      (req.headers.host as string)?.toLowerCase() ||
      site?.toLowerCase() ||
      ''

    const date = new Date().toISOString().slice(0, 10)

    // 寫入 Neon（原 pageViewLog 含 IP/地理位置，屬個資，不可留在公開 dataset）
    await ensureTables()
    await query(
      `INSERT INTO page_views (view_date, page, title, referer, user_agent, host, ip, country, region, city)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        date,
        cleanPage,
        typeof title === 'string' ? title.slice(0, 200) : '',
        typeof (referrer || referer) === 'string' ? (referrer || referer).slice(0, 500) : '',
        ua,
        host,
        ip,
        countryCode,
        region,
        city,
      ]
    )

    res.status(200).json({ ok: true })
  } catch (err: any) {
    console.error('track-view error:', err)
    res.status(500).json({ ok: false, message: err?.message || 'server error' })
  }
}
