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
  group_name: string | null
  submittedByName: string
  reports: Array<Record<string, any>>
}
type Group = { _id: string; name: string }
type AdminData = {
  users: AdminUser[]
  members: Member[]
  donations: Donation[]
  groupReports: GroupReport[]
  groups: Group[]
}

const TABS = [
  { key: 'users', label: '會員審核' },
  { key: 'members', label: '會友名單' },
  { key: 'donations', label: '奉獻紀錄' },
  { key: 'reports', label: '小組回報' },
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
  const [data, setData] = useState<AdminData | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [memberQuery, setMemberQuery] = useState('')
  const [editing, setEditing] = useState<Member | null>(null)
  const [openReport, setOpenReport] = useState<string | null>(null)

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
  const donationTotal = useMemo(
    () => (data?.donations || []).reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [data]
  )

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
              管理員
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
            會員、名單、奉獻與小組回報資料存於 Neon，僅長老與管理員可存取。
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
              <p className="text-sm text-[#7b8179]">最近 {data.groupReports.length} 份回報</p>
              <ul className="mt-3 space-y-2">
                {data.groupReports.map((report) => {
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
            </section>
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
  if (authorization.access.role !== 'elder' && !authorization.access.isAdmin) {
    return { redirect: { destination: '/member/forbidden', permanent: false } }
  }
  return { props: {} }
}
