import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import type { GetServerSideProps } from 'next'
import NavBar from '@/components/NavBar'
import Footer from '@/components/Footer'
import { contentClient as sanityClient } from '@/lib/sanity.client'
import { worshipSongsQuery, type WorshipSong } from '@/lib/queries'
import { authorizeMemberPage } from '@/lib/member-access'

type Props = { songs: WorshipSong[] }
type SongMeta = {songId: string; musicalKey?: string; tempoBpm?: number}

const PAGE_SIZE = 60
const SETLIST_KEY = 'nk-worship-setlist-v1'

const THEME_ORDER = [
  '尊崇敬拜',
  '神的愛、恩典與感謝',
  '十字架、救贖與福音',
  '信心、倚靠與平安',
  '禱告、渴慕與親近神',
  '聖靈、更新與醫治',
  '奉獻委身與生命成長',
  '教會合一與彼此相愛',
  '復興、宣教與使命',
  '待人工分類',
]

const FLOW_ORDER = ['開場歡呼', '尊崇敬拜', '回應奉獻', '差遣祝福']

const OCCASION_ORDER = [
  '聖誕',
  '復活節',
  '聖餐',
  '洗禮',
  '婚禮',
  '安息禮拜',
  '母親節／家庭',
  '兒少',
  '青年',
  '小組',
  '宣教主日',
  '跨年／感恩',
]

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

function SongCard({
  song,
  index,
  inSetlist,
  onToggleSetlist,
  isFavorite,
  onToggleFavorite,
  onEdit,
  personalKey,
  personalTempo,
}: {
  song: WorshipSong
  index: number
  inSetlist: boolean
  onToggleSetlist: (song: WorshipSong) => void
  isFavorite: boolean
  onToggleFavorite: (song: WorshipSong) => void
  onEdit: (song: WorshipSong) => void
  personalKey?: string
  personalTempo?: number
}) {
  const effectiveKey = personalKey || song.musicalKey
  const effectiveTempo = personalTempo || song.tempoBpm
  const isPersonal = Boolean(personalKey || personalTempo)
  const themeClass = themeColors[song.theme || ''] || 'bg-stone-50 text-stone-700 border-stone-200'
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-[#ded8cc] bg-[#fffdf8] p-4 sm:p-5 shadow-[0_12px_35px_-28px_rgba(31,41,36,.8)] transition duration-300 hover:-translate-y-1 hover:border-[#b77a45] hover:shadow-[0_20px_45px_-25px_rgba(93,61,34,.35)]">
      {song.youtubeThumbnail && (
        <a
          href={song.youtubeUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`觀看 ${song.title}`}
          className="relative -mx-4 -mt-4 mb-4 block aspect-video sm:-mx-5 sm:-mt-5 sm:mb-5 overflow-hidden bg-[#e9e1d4]"
        >
          <img src={song.youtubeThumbnail} alt={`${song.title} 影片縮圖`} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/25">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/55 text-white opacity-0 transition group-hover:opacity-100">
              <PlayIcon />
            </span>
          </span>
        </a>
      )}
      <div className="relative flex items-start justify-between gap-4">
        <span className="font-mono text-xs tracking-[.16em] text-[#a18669]">{String(index + 1).padStart(3, '0')}</span>
        {song.theme && <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${themeClass}`}>{song.theme}</span>}
      </div>
      <h2 className="relative mt-3 text-lg sm:mt-7 sm:min-h-[3.5rem] sm:text-xl font-semibold leading-snug tracking-wide text-[#26382f]">{song.title}</h2>
      <div className="mt-3 space-y-1 text-sm sm:mt-5 text-[#7b8179]">
        <p className="font-medium text-[#58665e]"><span className="mr-2 text-[10px] font-bold tracking-wider text-[#a65f36]">事工</span>{song.ministry}</p>
        <p className="truncate"><span className="mr-2 text-[10px] font-bold tracking-wider text-[#a65f36]">專輯</span>{song.album || <span className="text-[#b9bcb2]">未填</span>}</p>
        {(effectiveKey || effectiveTempo) && (
          <p><span className="mr-2 text-[10px] font-bold tracking-wider text-[#a65f36]">編排</span>{effectiveKey ? `${effectiveKey} 調` : ''}{effectiveKey && effectiveTempo ? ' · ' : ''}{effectiveTempo ? `${effectiveTempo} BPM` : ''}{isPersonal ? <span className="ml-1.5 text-[11px] text-[#3f6250]">（我的）</span> : null}</p>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t sm:mt-5 border-[#eee8dd] pt-4">
        <span className="flex flex-wrap gap-1.5">
          {(song.occasionTags || []).map((tag) => (
            <span key={tag} className="rounded-full bg-[#f1ead9] px-2 py-0.5 text-[11px] font-medium text-[#8a6a3b]">{tag}</span>
          ))}
          {(song.flowTags || []).map((tag) => (
            <span key={tag} className="rounded-full bg-[#e4eee7] px-2 py-0.5 text-[11px] font-medium text-[#3f6250]">{tag}</span>
          ))}
        </span>
        <span className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => onToggleFavorite(song)}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? '取消收藏' : '收藏'}
            className={`text-base leading-none ${isFavorite ? 'text-[#c0392b]' : 'text-[#c9c4b8] hover:text-[#c0392b]'}`}
          >
            {isFavorite ? '♥' : '♡'}
          </button>
          <button
            type="button"
            onClick={() => onToggleSetlist(song)}
            aria-pressed={inSetlist}
            className={`text-sm font-semibold ${inSetlist ? 'text-[#734329]' : 'text-[#a65f36] hover:text-[#734329]'}`}
          >
            {inSetlist ? '✓ 已加入' : '＋ 歌單'}
          </button>
          <button type="button" onClick={() => onEdit(song)} className="text-sm font-semibold text-[#a65f36] hover:text-[#734329]">編輯</button>
          {song.youtubeUrl && <a href={song.youtubeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#a65f36] no-underline hover:text-[#734329]"><PlayIcon />觀看</a>}
        </span>
      </div>
    </article>
  )
}

export default function WorshipSongsPage({songs: initialSongs}: Props) {
  const [songs, setSongs] = useState(initialSongs)
  const [editing, setEditing] = useState<WorshipSong | null>(null)
  const [query, setQuery] = useState('')
  const [ministriesSelected, setMinistriesSelected] = useState<string[]>([])
  const [theme, setTheme] = useState('全部主題')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [favoriteIds, setFavoriteIds] = useState<string[]>([])
  const [songMeta, setSongMeta] = useState<SongMeta[]>([])
  const [sharedIds, setSharedIds] = useState<string[] | null>(null)
  const [linkCopied, setLinkCopied] = useState(false)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [setlistIds, setSetlistIds] = useState<string[]>([])
  const [setlistOpen, setSetlistOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [setlistLoaded, setSetlistLoaded] = useState(false)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const deferredQuery = useDeferredValue(query)

  useEffect(() => {
    let localIds: string[] = []
    try {
      const saved = window.localStorage.getItem(SETLIST_KEY)
      if (saved) localIds = JSON.parse(saved) as string[]
    } catch {
      // ignore malformed storage
    }
    fetch('/api/member/worship-setlist')
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('load failed'))))
      .then((data: {songIds?: string[]; favoriteIds?: string[]; songMeta?: SongMeta[]}) => {
        const serverIds = Array.isArray(data.songIds) ? data.songIds : []
        // 帳號已有歌單時以帳號為準；帳號為空時沿用本機既有歌單並上傳
        setSetlistIds(serverIds.length > 0 ? serverIds : localIds)
        setFavoriteIds(Array.isArray(data.favoriteIds) ? data.favoriteIds : [])
        setSongMeta(Array.isArray(data.songMeta) ? data.songMeta : [])
      })
      .catch(() => setSetlistIds(localIds))
      .finally(() => setSetlistLoaded(true))
    const shared = new URLSearchParams(window.location.search).get('setlist')
    if (shared) setSharedIds(shared.split(',').filter(Boolean))
  }, [])

  useEffect(() => {
    if (!setlistLoaded) return
    try {
      window.localStorage.setItem(SETLIST_KEY, JSON.stringify(setlistIds))
    } catch {
      // ignore storage failures
    }
    setSaveState('saving')
    const timer = window.setTimeout(() => {
      fetch('/api/member/worship-setlist', {
        method: 'PUT',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({songIds: setlistIds, favoriteIds, songMeta}),
      })
        .then((response) => setSaveState(response.ok ? 'saved' : 'error'))
        .catch(() => setSaveState('error'))
    }, 600)
    return () => window.clearTimeout(timer)
  }, [setlistIds, favoriteIds, songMeta, setlistLoaded])

  const ministries = useMemo(
    () => Array.from(new Set(songs.map((song) => song.ministry))).sort(),
    [songs]
  )
  const ministryCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const song of songs) counts.set(song.ministry, (counts.get(song.ministry) || 0) + 1)
    return counts
  }, [songs])
  const toggleMinistry = (name: string) =>
    setMinistriesSelected((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    )
  const themeCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const song of songs) {
      if (song.theme) counts.set(song.theme, (counts.get(song.theme) || 0) + 1)
    }
    return counts
  }, [songs])

  const normalizedQuery = deferredQuery.trim().toLocaleLowerCase('zh-TW')
  const filtered = useMemo(
    () =>
      songs.filter((song) => {
        const text = `${song.title} ${song.ministry} ${song.album || ''} ${song.theme || ''} ${(song.occasionTags || []).join(' ')} ${(song.flowTags || []).join(' ')} ${song.musicalKey || ''} ${(song.tags || []).join(' ')}`.toLocaleLowerCase('zh-TW')
        return (
          (!normalizedQuery || text.includes(normalizedQuery)) &&
          (ministriesSelected.length === 0 || ministriesSelected.includes(song.ministry)) &&
          (theme === '全部主題' || song.theme === theme) &&
          (!favoritesOnly || favoriteIds.includes(song._id))
        )
      }),
    [songs, normalizedQuery, ministriesSelected, theme, favoritesOnly, favoriteIds]
  )

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [normalizedQuery, ministriesSelected, theme, favoritesOnly])

  const visible = filtered.slice(0, visibleCount)
  const songById = useMemo(() => new Map(songs.map((song) => [song._id, song])), [songs])
  const setlist = setlistIds
    .map((id) => songById.get(id))
    .filter((song): song is WorshipSong => Boolean(song))

  const toggleSetlist = (song: WorshipSong) => {
    setSetlistIds((prev) =>
      prev.includes(song._id) ? prev.filter((id) => id !== song._id) : [...prev, song._id]
    )
  }

  const moveSetlist = (index: number, direction: -1 | 1) => {
    setSetlistIds((prev) => {
      const next = [...prev]
      const target = index + direction
      if (target < 0 || target >= next.length) return prev
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const copySetlist = async () => {
    const text = setlist
      .map((song, index) => `${index + 1}. ${song.title}（${song.ministry}${song.album ? ` · ${song.album}` : ''}）${song.youtubeUrl ? `\n   ${song.youtubeUrl}` : ''}`)
      .join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard unavailable
    }
  }

  const toggleFavorite = (song: WorshipSong) => {
    setFavoriteIds((prev) =>
      prev.includes(song._id) ? prev.filter((id) => id !== song._id) : [...prev, song._id]
    )
  }

  const copyShareLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?setlist=${setlistIds.join(',')}`
    try {
      await navigator.clipboard.writeText(url)
      setLinkCopied(true)
      window.setTimeout(() => setLinkCopied(false), 2000)
    } catch {
      // clipboard unavailable
    }
  }

  const metaById = useMemo(() => new Map(songMeta.map((meta) => [meta.songId, meta])), [songMeta])

  const saveEdit = async (values: {album: string; musicalKey: string; tempoBpm: string; flowTags: string[]}) => {
    if (!editing) return
    const response = await fetch('/api/member/worship-song-meta', {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        songId: editing._id,
        album: values.album,
        flowTags: values.flowTags,
      }),
    })
    if (!response.ok) throw new Error('save failed')
    setSongs((prev) =>
      prev.map((song) =>
        song._id === editing._id
          ? {
              ...song,
              album: values.album.trim() || undefined,
              flowTags: values.flowTags,
            }
          : song
      )
    )
    // 調性／速度為個人設定，只存自己帳號，不改共享歌曲資料
    setSongMeta((prev) => {
      const rest = prev.filter((meta) => meta.songId !== editing._id)
      if (!values.musicalKey && !values.tempoBpm) return rest
      return [
        ...rest,
        {
          songId: editing._id,
          ...(values.musicalKey ? {musicalKey: values.musicalKey} : {}),
          ...(values.tempoBpm ? {tempoBpm: Number(values.tempoBpm)} : {}),
        },
      ]
    })
    setEditing(null)
  }

  const chipClass = (active: boolean) =>
    `w-auto max-w-full flex-none whitespace-nowrap rounded-full border px-3 py-2 text-[13px] font-semibold transition sm:px-4 sm:py-2.5 sm:text-sm ${
      active
        ? 'border-[#a65f36] bg-[#a65f36] text-white'
        : 'border-[#ded8cc] bg-white text-[#58665e] hover:border-[#b77a45] hover:text-[#734329]'
    }`

  return (
    <div className="min-h-screen bg-[#f4f1ea] text-[#26382f]">
      <NavBar />
      <main className="pt-24 md:pt-32">
        <section className="relative overflow-hidden bg-[#1f322d] px-4 py-5 text-[#f8f2e8] md:px-10 md:py-24">
          <div className="absolute -right-20 -top-32 h-96 w-96 rounded-full border border-[#b78a5e]/25" />
          <div className="absolute -right-4 -top-16 h-64 w-64 rounded-full border border-[#b78a5e]/20" />
          <div className="relative mx-auto max-w-7xl">
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[.28em] text-[#d8aa78] md:mb-4 md:text-xs md:tracking-[.35em]">南科福氣教會 · Worship Library</p>
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end md:gap-8">
              <div>
                <h1 className="max-w-2xl font-serif text-3xl leading-tight md:text-6xl">讓每一首歌，<br /><span className="text-[#e2b37c]">成為聚會的方向。</span></h1>
                <p className="mt-3 hidden max-w-xl text-xs leading-6 text-[#c8d0c8] sm:block md:mt-6 md:text-base md:leading-7">從歌名、事工與主題開始整理敬拜歌單，讓同工更快找到適合當週聚會的聲音。</p>
              </div>
              <div className="flex gap-8 border-t border-[#799080]/40 pt-3 md:gap-8 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                <div><strong className="block font-serif text-3xl text-[#fff8ec] md:text-4xl">{songs.length}</strong><span className="text-[10px] tracking-[.18em] text-[#aebdb1] md:text-xs">SONGS</span></div>
                <div><strong className="block font-serif text-3xl text-[#fff8ec] md:text-4xl">{ministries.length}</strong><span className="text-[10px] tracking-[.18em] text-[#aebdb1] md:text-xs">MINISTRIES</span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-4 pb-24 md:px-10 md:py-12 md:pb-28">
          <div className="rounded-2xl border border-[#ded8cc] bg-[#fdfbf7] p-3 shadow-sm md:p-4">
            <div>
              <label className="relative block">
                <span className="sr-only">搜尋歌曲</span>
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜尋歌名、事工、專輯或主題" className="w-full rounded-xl border border-[#ded8cc] bg-white py-3 pl-11 pr-4 text-sm text-[#26382f] outline-none placeholder:text-[#a5a69d] focus:border-[#a65f36] focus:ring-2 focus:ring-[#a65f36]/15" />
                <span className="pointer-events-none absolute left-4 top-3.5 text-[#9a9b91]"><SearchIcon /></span>
              </label>
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen((value) => !value)}
              aria-expanded={filtersOpen}
              className="mt-3 flex w-full items-center justify-between rounded-xl border border-[#ded8cc] bg-white px-4 py-2.5 text-sm font-semibold text-[#58665e] sm:hidden"
            >
              <span>篩選{theme !== '全部主題' ? ` · ${theme}` : ''}{ministriesSelected.length > 0 ? ` · ${ministriesSelected.length} 個事工` : ''}{favoritesOnly ? ' · 我的收藏' : ''}</span>
              <span>{filtersOpen ? '收合 ▴' : '展開 ▾'}</span>
            </button>
            <div className={filtersOpen ? 'block' : 'hidden sm:block'}>
            <p className="mt-4 text-[11px] font-bold tracking-[.2em] text-[#a65f36]">主題</p>
            <div className="mt-2 flex flex-wrap gap-2 sm:gap-2.5" aria-label="主題篩選">
              <button type="button" onClick={() => setTheme('全部主題')} className={chipClass(theme === '全部主題')}>
                全部主題 {songs.length}
              </button>
              {THEME_ORDER.filter((name) => themeCounts.has(name)).map((name) => (
                <button key={name} type="button" onClick={() => setTheme(name)} className={chipClass(theme === name)}>
                  {name} {themeCounts.get(name)}
                </button>
              ))}
            </div>
            <p className="mt-4 border-t border-[#eee8dd] pt-3 text-[11px] font-bold tracking-[.2em] text-[#a65f36]">事工（可複選）</p>
            <div className="mt-2 flex flex-wrap gap-2 sm:gap-2.5" aria-label="事工篩選（可複選）">
              <button type="button" onClick={() => setMinistriesSelected([])} className={chipClass(ministriesSelected.length === 0)}>
                全部事工 {songs.length}
              </button>
              {ministries.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={ministriesSelected.includes(name)}
                  onClick={() => toggleMinistry(name)}
                  className={chipClass(ministriesSelected.includes(name))}
                >
                  {ministriesSelected.includes(name) ? '✓ ' : ''}{name} {ministryCounts.get(name) || 0}
                </button>
              ))}
            </div>
            </div>
            <div className="mt-3 flex items-center justify-between px-1 text-xs text-[#8d9188]">
              <span>目前顯示 {visible.length} / {filtered.length} 首</span>
              <span className="flex items-center gap-3">
                <button
                  type="button"
                  aria-pressed={favoritesOnly}
                  onClick={() => setFavoritesOnly((value) => !value)}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${favoritesOnly ? 'border-[#c0392b] bg-[#c0392b] text-white' : 'border-[#ded8cc] bg-white text-[#c0392b] hover:border-[#c0392b]'}`}
                >
                  ♥ 我的收藏 {favoriteIds.length}
                </button>
                <button type="button" onClick={() => setSetlistOpen(true)} className="rounded-full bg-[#a65f36] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#734329]">
                  本週歌單{setlist.length > 0 ? ` · ${setlist.length} 首` : ''}
                </button>
                <button type="button" onClick={() => {setQuery('');setMinistriesSelected([]);setTheme('全部主題');setFavoritesOnly(false)}} className="font-semibold text-[#a65f36] hover:text-[#734329]">清除篩選</button>
              </span>
            </div>
          </div>

          {sharedIds && sharedIds.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#b77a45] bg-[#fdf3e3] px-4 py-3 text-sm text-[#734329]">
              <span>有人分享了一份歌單給你，共 {sharedIds.filter((id) => songById.has(id)).length} 首：{sharedIds.map((id) => songById.get(id)?.title).filter(Boolean).join('、')}</span>
              <span className="flex gap-2">
                <button type="button" onClick={() => {setSetlistIds(sharedIds.filter((id) => songById.has(id)));setSharedIds(null);setSetlistOpen(true)}} className="rounded-full bg-[#a65f36] px-4 py-2 font-semibold text-white hover:bg-[#734329]">匯入為我的歌單</button>
                <button type="button" onClick={() => setSharedIds(null)} className="rounded-full border border-[#b77a45] px-4 py-2 font-semibold hover:bg-white">略過</button>
              </span>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="py-24 text-center text-[#7b8179]">找不到符合條件的歌曲。</div>
          ) : (
            <>
              <div className="mt-5 grid gap-3 sm:mt-8 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visible.map((song, index) => (
                  <SongCard
                    key={song._id}
                    song={song}
                    index={index}
                    inSetlist={setlistIds.includes(song._id)}
                    onToggleSetlist={toggleSetlist}
                    isFavorite={favoriteIds.includes(song._id)}
                    onToggleFavorite={toggleFavorite}
                    onEdit={setEditing}
                    personalKey={metaById.get(song._id)?.musicalKey}
                    personalTempo={metaById.get(song._id)?.tempoBpm}
                  />
                ))}
              </div>
              {visibleCount < filtered.length && (
                <div className="mt-10 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                    className="rounded-full border border-[#b77a45] bg-[#fffdf8] px-6 py-3 text-sm font-semibold text-[#734329] transition hover:bg-[#f6efe2]"
                  >
                    載入更多（還有 {filtered.length - visibleCount} 首）
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>
      <Footer />

      {setlist.length > 0 && !setlistOpen && (
        <button
          type="button"
          onClick={() => setSetlistOpen(true)}
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-[#a65f36] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_16px_35px_-12px_rgba(115,67,41,.7)] transition hover:bg-[#734329]"
        >
          本週歌單
          <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-white px-1.5 text-xs font-bold text-[#734329]">{setlist.length}</span>
        </button>
      )}

      {setlistOpen && (
        <div className="fixed inset-0 z-50" role="dialog" aria-label="本週歌單">
          <button type="button" aria-label="關閉歌單" onClick={() => setSetlistOpen(false)} className="absolute inset-0 h-full w-full bg-black/40" />
          <aside className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-[#fffdf8] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#eee8dd] px-5 py-4">
              <h2 className="text-lg font-semibold text-[#26382f]">
                本週歌單 · {setlist.length} 首
                <span className="ml-2 text-xs font-normal text-[#9a9b91]">
                  {saveState === 'saving' ? '儲存到帳號中…' : saveState === 'saved' ? '已儲存到帳號' : saveState === 'error' ? '帳號儲存失敗，暫存本機' : ''}
                </span>
              </h2>
              <button type="button" aria-label="關閉" onClick={() => setSetlistOpen(false)} className="px-2 text-xl font-semibold text-[#7b8179] hover:text-[#734329]">✕</button>
            </div>
            {setlist.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-[#7b8179]">尚未加入歌曲，點卡片上的「＋歌單」即可加入。</p>
            ) : (
              <ol className="flex-1 space-y-2 overflow-y-auto px-5 py-4">
                {setlist.map((song, index) => (
                  <li key={song._id} className="flex items-center justify-between gap-3 rounded-xl border border-[#eee8dd] bg-white px-3 py-2.5 text-sm">
                    <span className="min-w-0">
                      <span className="mr-2 font-mono text-xs text-[#a18669]">{index + 1}</span>
                      <span className="font-semibold text-[#26382f]">{song.title}</span>
                      <span className="mt-0.5 block truncate text-xs text-[#7b8179]">{song.ministry}{song.theme ? ` · ${song.theme}` : ''}{(metaById.get(song._id)?.musicalKey || song.musicalKey) ? ` · ${metaById.get(song._id)?.musicalKey || song.musicalKey} 調` : ''}{(metaById.get(song._id)?.tempoBpm || song.tempoBpm) ? ` · ${metaById.get(song._id)?.tempoBpm || song.tempoBpm} BPM` : ''}{song.album ? ` · ${song.album}` : ''}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1 text-[#a65f36]">
                      <button type="button" aria-label="上移" onClick={() => moveSetlist(index, -1)} className="px-1.5 py-1 font-semibold hover:text-[#734329]">↑</button>
                      <button type="button" aria-label="下移" onClick={() => moveSetlist(index, 1)} className="px-1.5 py-1 font-semibold hover:text-[#734329]">↓</button>
                      <button type="button" aria-label="移除" onClick={() => toggleSetlist(song)} className="px-1.5 py-1 font-semibold hover:text-[#734329]">✕</button>
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {setlist.length > 0 && (
              <div className="flex items-center justify-between border-t border-[#eee8dd] px-5 py-4 text-sm font-semibold">
                <span className="flex gap-2">
                  <button type="button" onClick={copySetlist} className="rounded-full bg-[#a65f36] px-5 py-2.5 text-white transition hover:bg-[#734329]">
                    {copied ? '已複製 ✓' : '複製歌單'}
                  </button>
                  <button type="button" onClick={copyShareLink} className="rounded-full border border-[#b77a45] px-5 py-2.5 text-[#734329] transition hover:bg-[#f6efe2]">
                    {linkCopied ? '連結已複製 ✓' : '分享連結'}
                  </button>
                </span>
                <button type="button" onClick={() => setSetlistIds([])} className="text-[#9a9b91] hover:text-[#734329]">清空歌單</button>
              </div>
            )}
          </aside>
        </div>
      )}
      {editing && (
        <EditSongModal song={editing} personal={metaById.get(editing._id)} onClose={() => setEditing(null)} onSave={saveEdit} />
      )}
    </div>
  )
}

function EditSongModal({
  song,
  personal,
  onClose,
  onSave,
}: {
  song: WorshipSong
  personal?: SongMeta
  onClose: () => void
  onSave: (values: {album: string; musicalKey: string; tempoBpm: string; flowTags: string[]}) => Promise<void>
}) {
  const [album, setAlbum] = useState(song.album || '')
  const [musicalKey, setMusicalKey] = useState(personal?.musicalKey || song.musicalKey || '')
  const [tempoBpm, setTempoBpm] = useState(personal?.tempoBpm ? String(personal.tempoBpm) : song.tempoBpm ? String(song.tempoBpm) : '')
  const [flowTags, setFlowTags] = useState<string[]>(song.flowTags || [])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const inputClass =
    'w-full rounded-xl border border-[#ded8cc] bg-white px-3 py-2.5 text-sm text-[#26382f] outline-none focus:border-[#a65f36] focus:ring-2 focus:ring-[#a65f36]/15'
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-label={`編輯 ${song.title}`}>
      <button type="button" aria-label="關閉" onClick={onClose} className="absolute inset-0 h-full w-full bg-black/40" />
      <div className="relative w-full max-w-md rounded-t-3xl bg-[#fffdf8] p-5 shadow-2xl sm:rounded-3xl">
        <h2 className="text-lg font-semibold text-[#26382f]">編輯編排資料</h2>
        <p className="mt-1 text-sm text-[#7b8179]">{song.title} · {song.ministry}</p>
        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="mb-1 block text-xs font-bold tracking-wider text-[#a65f36]">專輯（共享）</span>
            <input value={album} onChange={(event) => setAlbum(event.target.value)} placeholder="專輯名稱" className={inputClass} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-bold tracking-wider text-[#a65f36]">調性（我的）</span>
              <select value={musicalKey} onChange={(event) => setMusicalKey(event.target.value)} className={inputClass}>
                <option value="">未填</option>
                {['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'].map((key) => (
                  <option key={key} value={key}>{key} 調</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-bold tracking-wider text-[#a65f36]">速度 BPM（我的）</span>
              <input value={tempoBpm} onChange={(event) => setTempoBpm(event.target.value.replace(/[^0-9]/g, ''))} inputMode="numeric" placeholder="如 72" className={inputClass} />
            </label>
          </div>
          <div>
            <span className="mb-2 block text-xs font-bold tracking-wider text-[#a65f36]">敬拜流程標籤（共享，可多選）</span>
            <div className="flex flex-wrap gap-2">
              {FLOW_ORDER.map((tag) => {
                const active = flowTags.includes(tag)
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFlowTags((prev) => (active ? prev.filter((item) => item !== tag) : [...prev, tag]))}
                    className={`rounded-full border px-3.5 py-2 text-sm font-semibold transition ${active ? 'border-[#3f6250] bg-[#3f6250] text-white' : 'border-[#ded8cc] bg-white text-[#58665e] hover:border-[#3f6250]'}`}
                  >
                    {tag}
                  </button>
                )
              })}
            </div>
          </div>
          {error && <p className="text-sm text-[#c0392b]">{error}</p>}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-full border border-[#ded8cc] px-5 py-2.5 text-sm font-semibold text-[#58665e]">取消</button>
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              setSaving(true)
              setError('')
              try {
                await onSave({album, musicalKey, tempoBpm, flowTags})
              } catch {
                setError('儲存失敗，請稍後再試。')
                setSaving(false)
              }
            }}
            className="rounded-full bg-[#a65f36] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#734329] disabled:opacity-50"
          >
            {saving ? '儲存中…' : '儲存'}
          </button>
        </div>
      </div>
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
