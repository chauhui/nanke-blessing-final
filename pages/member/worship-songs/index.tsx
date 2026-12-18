import { useDeferredValue, useState } from 'react'
import type { GetServerSideProps } from 'next'
import NavBar from '@/components/NavBar'
import Footer from '@/components/Footer'
import { contentClient as sanityClient } from '@/lib/sanity.client'
import { worshipSongsQuery, type WorshipSong } from '@/lib/queries'
import { authorizeMemberPage } from '@/lib/member-access'

type Props = { songs: WorshipSong[] }

const themeColors: Record<string, string> = {
  '尊崇敬拜': 'bg-amber-50 text-amber-800 border-amber-200',
  '神的愛、恩典與感謝': 'bg-rose-50 text-rose-800 border-rose-200',
  '十字架、救贖與福音': 'bg-red-50 text-red-800 border-red-200',
  '信心、倚靠與平安': 'bg-sky-50 text-sky-800 border-sky-200',
  '禱告、渴慕與親近神': 'bg-violet-50 text-violet-800 border-violet-200',
  '聖靈、更新與醫治': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  '奉獻委身與生命成長': 'bg-lime-50 text-lime-800 border-lime-200',
  '教會合一與彼此相愛': 'bg-teal-50 text-teal-800 border-teal-200',
  '復興、宣教與使命': 'bg-orange-50 text-orange-800 border-orange-200',
}

function SearchIcon() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 5 5" /></svg>
}

function PlayIcon() {
  return <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="m8 5 11 7-11 7V5Z" /></svg>
}

function SongCard({song, index}: {song: WorshipSong; index: number}) {
  const themeClass = themeColors[song.theme || ''] || 'bg-stone-50 text-stone-700 border-stone-200'
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-[#ded8cc] bg-[#fffdf8] p-5 shadow-[0_12px_35px_-28px_rgba(31,41,36,.8)] transition duration-300 hover:-translate-y-1 hover:border-[#b77a45] hover:shadow-[0_20px_45px_-25px_rgba(93,61,34,.35)]">
      {song.youtubeThumbnail && <div className="-mx-5 -mt-5 mb-5 aspect-video overflow-hidden bg-[#e9e1d4]"><img src={song.youtubeThumbnail} alt={`${song.title} 影片縮圖`} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /></div>}
      <div className="relative flex items-start justify-between gap-4">
        <span className="font-mono text-xs tracking-[.16em] text-[#a18669]">{String(index + 1).padStart(3, '0')}</span>
        {song.theme && <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${themeClass}`}>{song.theme}</span>}
      </div>
      <h2 className="relative mt-7 min-h-[3.5rem] text-xl font-semibold leading-snug tracking-wide text-[#26382f]">{song.title}</h2>
      <div className="mt-5 space-y-1 text-sm text-[#7b8179]">
        <p className="font-medium text-[#58665e]"><span className="mr-2 text-[10px] font-bold tracking-wider text-[#a65f36]">事工</span>{song.ministry}</p>
        {song.album && <p className="truncate"><span className="mr-2 text-[10px] font-bold tracking-wider text-[#a65f36]">專輯</span>{song.album}</p>}
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-[#eee8dd] pt-4">
        <span className="text-xs text-[#9a9b91]">{song.verificationStatus || '待查核'}{song.verificationLevel ? ` · ${song.verificationLevel}` : ''}{song.occasionTags?.length ? ` · ${song.occasionTags.join('、')}` : ''}</span>
        {song.youtubeUrl && <a href={song.youtubeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#a65f36] no-underline hover:text-[#734329]"><PlayIcon />觀看</a>}
      </div>
    </article>
  )
}

export default function WorshipSongsPage({songs}: Props) {
  const [query, setQuery] = useState('')
  const [ministry, setMinistry] = useState('全部事工')
  const [theme, setTheme] = useState('全部主題')
  const [status, setStatus] = useState('全部狀態')
  const deferredQuery = useDeferredValue(query)
  const ministries = ['全部事工', ...Array.from(new Set(songs.map((song) => song.ministry))).sort()]
  const themes = ['全部主題', ...Array.from(new Set(songs.map((song) => song.theme).filter(Boolean) as string[])).sort()]
  const statuses = ['全部狀態', ...Array.from(new Set(songs.map((song) => song.verificationStatus || '待查核'))).sort()]
  const normalizedQuery = deferredQuery.trim().toLocaleLowerCase('zh-TW')
  const filtered = songs.filter((song) => {
    const text = `${song.title} ${song.ministry} ${song.album || ''}`.toLocaleLowerCase('zh-TW')
    return (!normalizedQuery || text.includes(normalizedQuery)) &&
      (ministry === '全部事工' || song.ministry === ministry) &&
      (theme === '全部主題' || song.theme === theme) &&
      (status === '全部狀態' || (song.verificationStatus || '待查核') === status)
  })

  return (
    <div className="min-h-screen bg-[#f4f1ea] text-[#26382f]">
      <NavBar />
      <main className="pt-24 md:pt-32">
        <section className="relative overflow-hidden bg-[#1f322d] px-4 py-8 text-[#f8f2e8] md:px-10 md:py-24">
          <div className="absolute -right-20 -top-32 h-96 w-96 rounded-full border border-[#b78a5e]/25" />
          <div className="absolute -right-4 -top-16 h-64 w-64 rounded-full border border-[#b78a5e]/20" />
          <div className="relative mx-auto max-w-7xl">
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[.28em] text-[#d8aa78] md:mb-4 md:text-xs md:tracking-[.35em]">南科福氣教會 · Worship Library</p>
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end md:gap-8">
              <div>
                <h1 className="max-w-2xl font-serif text-3xl leading-tight md:text-6xl">讓每一首歌，<br /><span className="text-[#e2b37c]">成為聚會的方向。</span></h1>
                <p className="mt-3 max-w-xl text-xs leading-6 text-[#c8d0c8] md:mt-6 md:text-base md:leading-7">從歌名、事工與主題開始整理敬拜歌單，讓同工更快找到適合當週聚會的聲音。</p>
              </div>
              <div className="flex gap-8 border-t border-[#799080]/40 pt-3 md:gap-8 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                <div><strong className="block font-serif text-3xl text-[#fff8ec] md:text-4xl">{songs.length}</strong><span className="text-[10px] tracking-[.18em] text-[#aebdb1] md:text-xs">SONGS</span></div>
                <div><strong className="block font-serif text-3xl text-[#fff8ec] md:text-4xl">{ministries.length - 1}</strong><span className="text-[10px] tracking-[.18em] text-[#aebdb1] md:text-xs">MINISTRIES</span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-5 md:px-10 md:py-12">
          <div className="rounded-2xl border border-[#ded8cc] bg-[#fdfbf7] p-3 shadow-sm md:p-4">
            <div className="grid gap-3 md:grid-cols-[minmax(240px,1.6fr)_repeat(3,minmax(150px,1fr))]">
              <label className="relative block">
                <span className="sr-only">搜尋歌曲</span>
                 <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜尋歌名、事工或專輯" className="w-full rounded-xl border border-[#ded8cc] bg-white py-3 pl-11 pr-4 text-sm text-[#26382f] outline-none placeholder:text-[#a5a69d] focus:border-[#a65f36] focus:ring-2 focus:ring-[#a65f36]/15" />
                <span className="pointer-events-none absolute left-4 top-3.5 text-[#9a9b91]"><SearchIcon /></span>
              </label>
              {[['ministry', ministry, setMinistry, ministries], ['theme', theme, setTheme, themes], ['status', status, setStatus, statuses]].map(([key, value, setter, options]) => (
                <select key={key as string} value={value as string} onChange={(event) => (setter as (value: string) => void)(event.target.value)} className="rounded-xl border border-[#ded8cc] bg-white px-4 py-3 text-sm text-[#58665e] outline-none focus:border-[#a65f36] focus:ring-2 focus:ring-[#a65f36]/15">
                  {(options as string[]).map((option) => <option key={option}>{option}</option>)}
                </select>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between px-1 text-xs text-[#8d9188]"><span>目前顯示 {filtered.length} 首</span><button type="button" onClick={() => {setQuery('');setMinistry('全部事工');setTheme('全部主題');setStatus('全部狀態')}} className="font-semibold text-[#a65f36] hover:text-[#734329]">清除篩選</button></div>
          </div>

          {filtered.length === 0 ? <div className="py-24 text-center text-[#7b8179]">找不到符合條件的歌曲。</div> : <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{filtered.map((song, index) => <SongCard key={song._id} song={song} index={index} />)}</div>}
        </section>
      </main>
      <Footer />
    </div>
  )
}

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
  const authorization = await authorizeMemberPage(ctx, 'worshipSongs')
  if (!authorization.allowed) {
    return {redirect: {destination: authorization.redirect, permanent: false}}
  }
  const songs = await sanityClient.fetch<WorshipSong[]>(worshipSongsQuery)
  return {props: {songs}}
}
