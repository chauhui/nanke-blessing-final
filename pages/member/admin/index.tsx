import {RoleChecks,staffRequest,type Grant} from '@/components/FinanceRoles'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { GetServerSideProps } from 'next'
import { getSession } from 'next-auth/react'
import NavBar from '@/components/NavBar'
import Footer from '@/components/Footer'
import { authorizeMemberDashboard } from '@/lib/member-access'
import { MEMBER_ROLES, MEMBER_ROLE_LABELS, type MemberRole } from '@/lib/member-roles'

type AdminUser = {
  id: string
  name: string
  email: string
  phone: string | null
  role: string
  is_approved: boolean
  is_admin: boolean
  created_at: string
}
type Member = {
  id: string
  name: string
  phone: string | null
  email: string | null
  birthday: string | null
  group_ids: string[]
}
type Donation = {
  id: string
  name: string
  amount: string | number
  type: string
  note: string
  created_at: string
}
type GroupReport = {
  id: string
  title: string
  report_date: string
  group_id?: string
  group_name: string | null
  submittedByName: string
  reports: Array<Record<string, any>>
}
type Group = { _id: string; name: string }
type Stats = {
  total: number
  today: number
  last7: number
  last30: number
  daily: Array<{ date: string; count: number }>
  topPages: Array<{ page: string; title: string; count: number }>
  topReferers: Array<{ referer: string; count: number }>
  countries: Array<{ country: string; count: number }>
  cities?: Array<{ city: string; region: string; country: string; count: number }>
  botsExcluded?: number
  excludedBots?: number
  excludedForeign?: number
}
type AdminData = {
  users: AdminUser[]
  members: Member[]
  donations: Donation[]
  groupReports: GroupReport[]
  groupReportsTotal?: number
  groups: Group[]
  stats?: Stats
}

const TABS = [
  { key: 'users', label: '會員審核' },
  { key: 'members', label: '會友名單' },
  { key: 'donations', label: '奉獻紀錄' },
  { key: 'reports', label: '小組回報' },
  { key: 'stats', label: '流量統計' },
] as const
type TabKey = (typeof TABS)[number]['key']

const inputClass =
  'w-full rounded-xl border border-[#ded8cc] bg-white px-3 py-2.5 text-sm text-[#26382f] outline-none focus:border-[#a65f36] focus:ring-2 focus:ring-[#a65f36]/15'
const btnPrimary =
  'rounded-full bg-[#a65f36] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#734329] disabled:opacity-50'
const btnGhost =
  'rounded-full border border-[#ded8cc] bg-white px-4 py-2 text-sm font-semibold text-[#58665e] transition hover:border-[#b77a45] hover:text-[#734329] disabled:opacity-50'
const btnDanger =
  'rounded-full border border-[#e3b7b0] bg-white px-4 py-2 text-sm font-semibold text-[#b03a2e] transition hover:bg-[#fdf0ee] disabled:opacity-50'

const fmtDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('zh-TW') : ''

export default function MemberAdminPage() {
  const [tab, setTab] = useState<TabKey>('users')
  useEffect(()=>{function back(e:Event){if(tab!=='users'){e.preventDefault();setTab('users')}}window.addEventListener('books-back',back);return ()=>window.removeEventListener('books-back',back)},[tab])
  const [data, setData] = useState<AdminData | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [memberQuery, setMemberQuery] = useState('')
  const [editing, setEditing] = useState<Member | null>(null)
  const [openReport, setOpenReport] = useState<string | null>(null)
  const [reportGroup, setReportGroup] = useState('')
  const [reportQuery, setReportQuery] = useState('')
  const [reportVisible, setReportVisible] = useState(30)

  const load = useCallback(async () => {
    setError('')
    const response = await fetch('/api/member/admin')
    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      setError(body.message || '載入失敗')
      return
    }
    setData((await response.json()) as AdminData)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const act = async (payload: Record<string, unknown>) => {
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/member/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        setError(body.message || '操作失敗')
        return false
      }
      await load()
      return true
    } finally {
      setBusy(false)
    }
  }

  const pendingUsers = useMemo(
    () => (data?.users || []).filter((user) => !user.is_approved),
    [data]
  )
  const approvedUsers = useMemo(
    () => (data?.users || []).filter((user) => user.is_approved),
    [data]
  )
  const groupName = useCallback(
    (groupId: string) => data?.groups.find((group) => group._id === groupId)?.name || groupId,
    [data]
  )
  const filteredMembers = useMemo(() => {
    const keyword = memberQuery.trim().toLowerCase()
    return (data?.members || []).filter(
      (member) =>
        !keyword ||
        member.name.toLowerCase().includes(keyword) ||
        (member.phone || '').includes(keyword) ||
        (member.email || '').toLowerCase().includes(keyword)
    )
  }, [data, memberQuery])
  const reportGroupOptions = useMemo(() => {
    const names = new Set<string>()
    for (const report of data?.groupReports || []) {
      const name = report.group_name || report.title
      if (name) names.add(name)
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'zh-TW'))
  }, [data])
  const filteredReports = useMemo(() => {
    const keyword = reportQuery.trim().toLowerCase()
    return (data?.groupReports || []).filter((report) => {
      const groupLabel = report.group_name || report.title || ''
      if (reportGroup && groupLabel !== reportGroup) return false
      if (!keyword) return true
      return (
        groupLabel.toLowerCase().includes(keyword) ||
        (report.title || '').toLowerCase().includes(keyword) ||
        (report.submittedByName || '').toLowerCase().includes(keyword)
      )
    })
  }, [data, reportGroup, reportQuery])
  const donationTotal = useMemo(
    () => (data?.donations || []).reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [data]
  )

  const [grants,setGrants]=useState<Record<string,Grant>>({})
  useEffect(()=>{if(data)staffRequest({op:'staff'}).then(a=>setGrants(Object.fromEntries(a.users.map((v:Grant)=>[v.id,v])))).catch(()=>setError('無法載入財務職務，請重新整理。'))},[data])
  const userRow = (user: AdminUser) => (
    <li
      key={user.id}
      className="flex flex-col gap-3 rounded-2xl border border-[#eee8dd] bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0">
        <p className="font-semibold text-[#26382f]">
          {user.name}
          {user.is_admin && (
            <span className="ml-2 rounded-full bg-[#f1ead9] px-2 py-0.5 text-[11px] font-semibold text-[#8a6a3b]">
              網站管理員
            </span>
          )}
          {!user.is_approved && (
            <span className="ml-2 rounded-full bg-[#fdecea] px-2 py-0.5 text-[11px] font-semibold text-[#b03a2e]">
              待審核
            </span>
          )}
        </p>
        <p className="mt-0.5 truncate text-sm text-[#7b8179]">
          {user.email}
          {user.phone ? ` · ${user.phone}` : ''} · 註冊 {fmtDate(user.created_at)}
        </p>
        {user.is_approved&&grants[user.id]&&<RoleChecks key={user.id} name={user.name+' '+user.email} user={grants[user.id]} done={v=>{setGrants(prev=>({...prev,[user.id]:v}));void load()}}/>}
        {!user.is_approved&&<small>核准後可勾選財務及網站管理職務</small>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {!user.is_approved ? (
          <>
            <button type="button" disabled={busy} className={btnPrimary}
              onClick={() => void act({ action: 'approveUser', id: user.id })}>
              核准
            </button>
            <button type="button" disabled={busy} className={btnDanger}
              onClick={() => {
                if (window.confirm(`拒絕並刪除「${user.name}」的註冊？`)) {
                  void act({ action: 'rejectUser', id: user.id, confirm: true })
                }
              }}>
              拒絕
            </button>
          </>
        ) : (
          <>
            <select
              aria-label={`${user.name} 的角色`}
              value={user.role}
              disabled={busy}
              onChange={(event) => void act({ action: 'setRole', id: user.id, role: event.target.value })}
              className="rounded-full border border-[#ded8cc] bg-white px-3 py-2 text-sm font-semibold text-[#58665e] outline-none focus:border-[#a65f36]"
            >
              {MEMBER_ROLES.map((role) => (
                <option key={role} value={role}>
                  {MEMBER_ROLE_LABELS[role as MemberRole]}
                </option>
              ))}
            </select>
            <button type="button" disabled={busy} className={btnGhost}
              onClick={() => {
                if (window.confirm(`停用「${user.name}」？停用後將無法登入。`)) {
                  void act({ action: 'setApproved', id: user.id, approved: false })
                }
              }}>
              停用
            </button>
            <button type="button" disabled={busy} className={btnDanger}
              onClick={() => {
                if (window.confirm(`永久刪除帳號「${user.name}」？此操作無法復原。`)) {
                  void act({ action: 'deleteUser', id: user.id, confirm: true })
                }
              }}>
              刪除
            </button>
          </>
        )}
      </div>
    </li>
  )

  return (
    <div className="min-h-screen bg-[#f4f1ea] text-[#26382f]">
      <NavBar />
      <main className="px-4 pb-20 pt-24 md:px-10 md:pt-32">
        <div className="mx-auto max-w-5xl">
          <p className="text-xs font-bold uppercase tracking-[.3em] text-[#a65f36]">Admin</p>
          <h1 className="mt-2 font-serif text-3xl md:text-4xl">網站管理</h1>
          <p className="mt-2 text-sm text-[#7b8179]">
            會員、名單、奉獻與小組回報資料存於 Neon，僅網站管理員可使用此後台。
          </p>

          <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="管理分頁">
            {TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={tab === item.key}
                onClick={() => setTab(item.key)}
                className={`rounded-full border px-4 py-2.5 text-sm font-semibold transition ${
                  tab === item.key
                    ? 'border-[#a65f36] bg-[#a65f36] text-white'
                    : 'border-[#ded8cc] bg-white text-[#58665e] hover:border-[#b77a45] hover:text-[#734329]'
                }`}
              >
                {item.label}
                {item.key === 'users' && pendingUsers.length > 0 ? `（待審 ${pendingUsers.length}）` : ''}
              </button>
            ))}
          </div>

          {error && (
            <p className="mt-4 rounded-2xl border border-[#e3b7b0] bg-[#fdf0ee] px-4 py-3 text-sm text-[#b03a2e]">
              {error}
            </p>
          )}
          {!data && !error && <p className="mt-10 text-center text-sm text-[#7b8179]">載入中…</p>}

          {data && tab === 'users' && (
            <section className="mt-6 space-y-6">
              {pendingUsers.length > 0 && (
                <div>
                  <h2 className="text-sm font-bold tracking-wider text-[#b03a2e]">
                    待審核（{pendingUsers.length}）
                  </h2>
                  <ul className="mt-3 space-y-2">{pendingUsers.map(userRow)}</ul>
                </div>
              )}
              <div>
                <h2 className="text-sm font-bold tracking-wider text-[#a65f36]">
                  已核准會員（{approvedUsers.length}）
                </h2>
                <ul className="mt-3 space-y-2">{approvedUsers.map(userRow)}</ul>
              </div>
            </section>
          )}

          {data && tab === 'members' && (
            <section className="mt-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <input
                  value={memberQuery}
                  onChange={(event) => setMemberQuery(event.target.value)}
                  placeholder="搜尋姓名、電話或 email"
                  className={`${inputClass} sm:max-w-sm`}
                />
                <button
                  type="button"
                  className={btnPrimary}
                  onClick={() =>
                    setEditing({ id: '', name: '', phone: '', email: '', birthday: '', group_ids: [] })
                  }
                >
                  ＋ 新增組員
                </button>
              </div>
              <p className="mt-3 text-xs text-[#8d9188]">共 {filteredMembers.length} 位</p>
              <ul className="mt-3 space-y-2">
                {filteredMembers.map((member) => (
                  <li
                    key={member.id}
                    className="flex flex-col gap-2 rounded-2xl border border-[#eee8dd] bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#26382f]">{member.name}</p>
                      <p className="mt-0.5 truncate text-sm text-[#7b8179]">
                        {[member.phone, member.email].filter(Boolean).join(' · ') || '未填聯絡方式'}
                      </p>
                      {(member.group_ids || []).length > 0 && (
                        <p className="mt-1.5 flex flex-wrap gap-1.5">
                          {member.group_ids.map((groupId) => (
                            <span key={groupId} className="rounded-full bg-[#e4eee7] px-2 py-0.5 text-[11px] font-medium text-[#3f6250]">
                              {groupName(groupId)}
                            </span>
                          ))}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button type="button" className={btnGhost} onClick={() => setEditing(member)}>
                        編輯
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        className={btnDanger}
                        onClick={() => {
                          if (window.confirm(`刪除組員「${member.name}」？`)) {
                            void act({ action: 'deleteMember', id: member.id, confirm: true })
                          }
                        }}
                      >
                        刪除
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data && tab === 'donations' && (
            <section className="mt-6">
              <p className="text-sm text-[#7b8179]">
                最近 {data.donations.length} 筆，合計{' '}
                <strong className="text-[#26382f]">NT$ {donationTotal.toLocaleString('zh-TW')}</strong>
              </p>
              <ul className="mt-3 space-y-2">
                {data.donations.map((donation) => (
                  <li
                    key={donation.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#eee8dd] bg-white px-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#26382f]">
                        {donation.name} · NT$ {Number(donation.amount).toLocaleString('zh-TW')}
                      </p>
                      <p className="mt-0.5 truncate text-sm text-[#7b8179]">
                        {donation.type}
                        {donation.note ? ` · ${donation.note}` : ''} · {fmtDate(donation.created_at)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      className={btnDanger}
                      onClick={() => {
                        if (window.confirm(`刪除「${donation.name}」這筆奉獻紀錄？`)) {
                          void act({ action: 'deleteDonation', id: donation.id, confirm: true })
                        }
                      }}
                    >
                      刪除
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data && tab === 'reports' && (
            <section className="mt-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <select
                  aria-label="依小組篩選"
                  value={reportGroup}
                  onChange={(event) => { setReportGroup(event.target.value); setReportVisible(30) }}
                  className={`${inputClass} sm:max-w-[220px]`}
                >
                  <option value="">全部小組</option>
                  {reportGroupOptions.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
                <input
                  value={reportQuery}
                  onChange={(event) => { setReportQuery(event.target.value); setReportVisible(30) }}
                  placeholder="搜尋提交者或小組"
                  className={`${inputClass} sm:max-w-sm`}
                />
              </div>
              <p className="mt-3 text-sm text-[#7b8179]">
                共 {(data.groupReportsTotal ?? data.groupReports.length).toLocaleString()} 份回報
                {filteredReports.length !== data.groupReports.length
                  ? `，篩選後 ${filteredReports.length} 份`
                  : ''}
                ，顯示 {Math.min(reportVisible, filteredReports.length)} 份
              </p>
              <ul className="mt-3 space-y-2">
                {filteredReports.slice(0, reportVisible).map((report) => {
                  const open = openReport === report.id
                  const memberName = (ref: string) =>
                    data.members.find((member) => member.id === ref)?.name || ref
                  return (
                    <li key={report.id} className="rounded-2xl border border-[#eee8dd] bg-white px-4 py-3.5">
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setOpenReport(open ? null : report.id)}
                        className="flex w-full items-center justify-between gap-3 text-left"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-[#26382f]">
                            {report.group_name || report.title}
                          </span>
                          <span className="mt-0.5 block text-sm text-[#7b8179]">
                            {fmtDate(report.report_date)} · 提交者 {report.submittedByName || '—'} ·{' '}
                            {(report.reports || []).length} 位組員
                          </span>
                        </span>
                        <span className="shrink-0 text-[#a65f36]">{open ? '▴' : '▾'}</span>
                      </button>
                      {open && (
                        <ul className="mt-3 space-y-1.5 border-t border-[#eee8dd] pt-3 text-sm text-[#58665e]">
                          {(report.reports || []).map((item, index) => (
                            <li key={index} className="flex flex-wrap gap-x-3 gap-y-0.5">
                              <span className="font-semibold text-[#26382f]">
                                {memberName(item.member?._ref || item.member || '')}
                              </span>
                              <span>{item.cellGroup ? '小組 ✓' : '小組 —'}</span>
                              <span>{item.sundayService ? '主日 ✓' : '主日 —'}</span>
                              <span>{item.devotion ? '靈修 ✓' : '靈修 —'}</span>
                              <span>{item.prayerMeeting ? '禱告會 ✓' : '禱告會 —'}</span>
                              {item.note ? <span className="text-[#7b8179]">{item.note}</span> : null}
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  )
                })}
              </ul>
              {filteredReports.length === 0 && (
                <p className="mt-4 text-sm text-[#7b8179]">沒有符合條件的回報。</p>
              )}
              {reportVisible < filteredReports.length && (
                <div className="mt-4 text-center">
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => setReportVisible((prev) => prev + 30)}
                  >
                    顯示更多（剩 {filteredReports.length - reportVisible} 份）
                  </button>
                </div>
              )}
            </section>
          )}

          {data && tab === 'stats' && (
            <StatsSection stats={data.stats} />
          )}
        </div>
      </main>
      <Footer />

      {editing && data && (
        <MemberEditModal
          member={editing}
          groups={data.groups}
          busy={busy}
          onClose={() => setEditing(null)}
          onSave={async (values) => {
            const ok = await act({ action: 'upsertMember', ...values })
            if (ok) setEditing(null)
          }}
        />
      )}
    </div>
  )
}

function StatsSection({ stats }: { stats?: Stats }) {
  if (!stats) return <p className="mt-6 text-sm text-[#7b8179]">尚無流量資料。</p>
  const maxDaily = Math.max(1, ...stats.daily.map((d) => d.count))
  const cards = [
    { label: '總瀏覽', value: stats.total },
    { label: '今日', value: stats.today },
    { label: '近 7 天', value: stats.last7 },
    { label: '近 30 天', value: stats.last30 },
  ]
  const rankList = (
    title: string,
    rows: Array<{ label: string; sub?: string; count: number }>
  ) => (
    <div className="rounded-2xl border border-[#eee8dd] bg-white px-4 py-4">
      <h3 className="text-sm font-bold tracking-wider text-[#a65f36]">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-[#7b8179]">近 30 天無資料</p>
      ) : (
        <ol className="mt-3 space-y-2">
          {rows.map((row, index) => (
            <li key={`${row.label}-${index}`} className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0">
                <span className="mr-2 font-bold text-[#b77a45]">{index + 1}</span>
                <span className="break-all font-medium text-[#26382f]">{row.label}</span>
                {row.sub ? <span className="block truncate pl-6 text-xs text-[#8d9188]">{row.sub}</span> : null}
              </span>
              <span className="shrink-0 font-semibold text-[#58665e]">{row.count.toLocaleString()}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
  return (
    <section className="mt-6 space-y-4">
      <p className="text-sm text-[#7b8179]">以下統計僅計台灣真人造訪，已排除機器人 {(stats.excludedBots ?? stats.botsExcluded ?? 0).toLocaleString()} 筆、國外造訪 {(stats.excludedForeign ?? 0).toLocaleString()} 筆（多為偽裝機器人）。</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-[#eee8dd] bg-white px-4 py-4 text-center">
            <p className="text-xs font-bold tracking-wider text-[#a65f36]">{card.label}</p>
            <p className="mt-1 text-2xl font-bold text-[#26382f]">{card.value.toLocaleString()}</p>
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-[#eee8dd] bg-white px-4 py-4">
        <h3 className="text-sm font-bold tracking-wider text-[#a65f36]">近 30 天每日瀏覽</h3>
        <div className="mt-4 flex h-36 items-end gap-[3px]" role="img" aria-label="近30天每日瀏覽長條圖">
          {stats.daily.map((day) => (
            <div key={day.date} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${day.date}：${day.count}`}>
              <span className="text-[9px] leading-none text-[#8d9188]">{day.count > 0 ? day.count : ''}</span>
              <div
                className="w-full rounded-t bg-[#b77a45]"
                style={{ height: `${Math.max(day.count > 0 ? 4 : 1, (day.count / maxDaily) * 110)}px` }}
              />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-[#8d9188]">
          <span>{stats.daily[0]?.date.slice(5)}</span>
          <span>{stats.daily[stats.daily.length - 1]?.date.slice(5)}</span>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {rankList('熱門頁面（近 30 天）', stats.topPages.map((r) => ({ label: r.title || r.page, sub: r.title ? r.page : undefined, count: r.count })))}
        <div className="space-y-4">
          {rankList('流量來源（近 30 天）', stats.topReferers.map((r) => ({ label: r.referer, count: r.count })))}
          {rankList('國家分布（近 30 天）', stats.countries.map((r) => ({ label: r.country, count: r.count })))}
          {rankList('城市分布（近 30 天）', (stats.cities ?? []).map((r) => ({ label: r.city, sub: [r.region, r.country].filter(Boolean).join(' · ') || undefined, count: r.count })))}
        </div>
      </div>
    </section>
  )
}

function MemberEditModal({
  member,
  groups,
  busy,
  onClose,
  onSave,
}: {
  member: Member
  groups: Group[]
  busy: boolean
  onClose: () => void
  onSave: (values: {
    id: string
    name: string
    phone: string
    email: string
    birthday: string
    groupIds: string[]
  }) => Promise<void>
}) {
  const [name, setName] = useState(member.name)
  const [phone, setPhone] = useState(member.phone || '')
  const [email, setEmail] = useState(member.email || '')
  const [birthday, setBirthday] = useState(
    member.birthday ? String(member.birthday).slice(0, 10) : ''
  )
  const [groupIds, setGroupIds] = useState<string[]>(member.group_ids || [])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-label="編輯組員">
      <button type="button" aria-label="關閉" onClick={onClose} className="absolute inset-0 h-full w-full bg-black/40" />
      <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-[#fffdf8] p-5 shadow-2xl sm:rounded-3xl">
        <h2 className="text-lg font-semibold text-[#26382f]">{member.id ? '編輯組員' : '新增組員'}</h2>
        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="mb-1 block text-xs font-bold tracking-wider text-[#a65f36]">姓名 *</span>
            <input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-bold tracking-wider text-[#a65f36]">電話</span>
              <input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" className={inputClass} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-bold tracking-wider text-[#a65f36]">生日</span>
              <input type="date" value={birthday} onChange={(event) => setBirthday(event.target.value)} className={inputClass} />
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-bold tracking-wider text-[#a65f36]">Email</span>
            <input value={email} onChange={(event) => setEmail(event.target.value)} inputMode="email" className={inputClass} />
          </label>
          <div>
            <span className="mb-2 block text-xs font-bold tracking-wider text-[#a65f36]">所屬小組（可多選）</span>
            <div className="flex flex-wrap gap-2">
              {groups.map((group) => {
                const active = groupIds.includes(group._id)
                return (
                  <button
                    key={group._id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setGroupIds((prev) =>
                        active ? prev.filter((id) => id !== group._id) : [...prev, group._id]
                      )
                    }
                    className={`rounded-full border px-3.5 py-2 text-sm font-semibold transition ${
                      active
                        ? 'border-[#3f6250] bg-[#3f6250] text-white'
                        : 'border-[#ded8cc] bg-white text-[#58665e] hover:border-[#3f6250]'
                    }`}
                  >
                    {group.name}
                  </button>
                )
              })}
              {groups.length === 0 && <p className="text-sm text-[#7b8179]">尚無小組清單（Sanity group）。</p>}
            </div>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={btnGhost}>取消</button>
          <button
            type="button"
            disabled={busy || !name.trim()}
            onClick={() => void onSave({ id: member.id, name: name.trim(), phone, email, birthday, groupIds })}
            className={btnPrimary}
          >
            {busy ? '儲存中…' : '儲存'}
          </button>
        </div>
      </div>
    </div>
  )
}

export const getServerSideProps: GetServerSideProps = async (ctx) => {
  const session = await getSession(ctx)
  if (!session?.user?.id) {
    return {
      redirect: {
        destination: `/auth/login?callbackUrl=${encodeURIComponent(ctx.resolvedUrl)}`,
        permanent: false,
      },
    }
  }
  const authorization = await authorizeMemberDashboard(ctx)
  if (!authorization.allowed) {
    return { redirect: { destination: authorization.redirect, permanent: false } }
  }
  if (!authorization.access.isAdmin) {
    return { redirect: { destination: '/member/forbidden', permanent: false } }
  }
  return { props: {} }
}
