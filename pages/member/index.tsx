import {useRoles,label} from '@/components/FinanceRoles'
import type { GetServerSideProps } from 'next'
import NavBar from '@/components/NavBar'
import Footer from '@/components/Footer'
import { authorizeMemberDashboard, type MemberAccessState } from '@/lib/member-access'
import { MEMBER_ROLE_LABELS, type MemberRole } from '@/lib/member-roles'

type Props = { practice:boolean; name: string; access: MemberAccessState }

const cards = [
  {key: 'worshipSongs', title: '敬拜歌單', description: '依事工、主題與查核狀態整理敬拜詩歌。', href: '/member/worship-songs', accent: 'bg-[#b87945]'},
  {key: 'resources', title: '資源中心', description: '查找教會文件、小組教材與常用表單。', href: '/member/resources', accent: 'bg-[#557a68]'},
  {key: 'sundayService', title: '主日信息', description: '查看近期主日信息與講道影片。', href: '/member/sunday-service', accent: 'bg-[#7b6b8f]'},
  {key: 'groupReport', title: '小組長回報', description: '提交與查看小組聚會回報資料。', href: '/member/group-report', accent: 'bg-[#a15f62]'},
] as const

export default function MemberIndex({name, access, practice}: Props) {
  const finance=useRoles(true)
  const showAdmin = access.isAdmin
  const roleLabel = MEMBER_ROLE_LABELS[access.role as MemberRole]

  return (
    <div className="min-h-screen bg-[#f4f1ea] text-[#26382f]">
      <NavBar />
      <main className="px-5 pb-20 pt-28 md:px-10 md:pt-40">
        <div className="mx-auto max-w-6xl">
          <section className="relative overflow-hidden rounded-[2rem] bg-[#1f322d] px-7 py-10 text-[#f8f2e8] shadow-[0_25px_70px_-35px_rgba(31,50,45,.65)] md:px-12 md:py-14">
            <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border border-[#d8aa78]/20" />
            <div className="absolute -bottom-28 right-20 h-56 w-56 rounded-full border border-[#d8aa78]/15" />
            <div className="relative max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[.3em] text-[#d8aa78]">Member space</p>
              <h1 className="mt-4 font-serif text-4xl leading-tight md:text-5xl">平安，{name}</h1>
              <p className="mt-5 text-sm leading-7 text-[#c8d0c8]">這裡是你的會友專區。從一個安靜的入口開始，找到今天需要的資源與服事工具。</p>
              <div className="mt-7 inline-flex rounded-full border border-[#80978a]/50 px-4 py-2 text-xs font-semibold tracking-[.12em] text-[#dfe8de]">目前角色：{roleLabel}</div>
            </div>
          </section>

          <section className="mt-10">
             <div className="mb-5 flex items-end justify-between gap-4"><div><p className="text-xs font-bold tracking-[.25em] text-[#a65f36]">YOUR DESK</p><h2 className="mt-2 font-serif text-3xl text-[#26382f]">今天要前往哪裡？</h2></div><span className="text-sm text-[#8d9188]">{cards.length + (finance.length?0:1) + finance.length + (showAdmin ? 1 : 0)} 項功能</span></div>
             <div className="grid gap-4 md:grid-cols-2">
               {finance.map(r=><a key={r} href={'/member/books/?duty='+encodeURIComponent(r)} className="group relative overflow-hidden rounded-2xl border border-[#ded8cc] bg-[#fffdf8] p-6 no-underline shadow-[0_12px_35px_-28px_rgba(31,41,36,.8)] transition duration-300 hover:-translate-y-1 hover:border-[#b77a45] hover:shadow-[0_22px_45px_-25px_rgba(93,61,34,.28)]"><span className="absolute left-0 top-0 h-full w-1.5 bg-[#557a68]" /><div className="flex items-start justify-between gap-5"><div><h3 className="text-xl font-semibold text-[#26382f] group-hover:text-[#a65f36]">{label(r)}面板 · V3.2</h3><p className="mt-3 max-w-md text-sm leading-7 text-[#7b8179]">{r==='出納'?'登錄收支、補件與付款。':r==='會計'?'覆核、對帳及查閱報表。':'管理試用帳、備份與月結。'}含職務教學與同工指南。</p></div><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f3eadc] text-lg text-[#a65f36] transition group-hover:bg-[#a65f36] group-hover:text-white">→</span></div></a>)}
               {!finance.length&&<a href="/member/finance/" className="rounded-2xl border border-[#ded8cc] bg-[#fffdf8] p-6"><h3 className="text-xl font-semibold">財務練習室 · V2.9.2 →</h3><p className="mt-3 text-[#7b8179]">{practice?"接續原有練習與同工指南":"操作教學及原有邀請碼綁定"}</p></a>}
 {showAdmin && <a href="/member/admin" className="group relative overflow-hidden rounded-2xl border border-[#ded8cc] bg-[#fffdf8] p-6 no-underline shadow-[0_12px_35px_-28px_rgba(31,41,36,.8)] transition duration-300 hover:-translate-y-1 hover:border-[#b77a45] hover:shadow-[0_22px_45px_-25px_rgba(93,61,34,.28)]"><span className="absolute left-0 top-0 h-full w-1.5 bg-[#8a6a3b]" /><div className="flex items-start justify-between gap-5"><div><h3 className="text-xl font-semibold text-[#26382f] group-hover:text-[#a65f36]">網站管理</h3><p className="mt-3 max-w-md text-sm leading-7 text-[#7b8179]">會員審核、會友名單、奉獻紀錄與小組回報（限網站管理員）。</p></div><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f3eadc] text-lg text-[#a65f36] transition group-hover:bg-[#a65f36] group-hover:text-white">→</span></div></a>}
               {cards.map((card) => {
                 const allowed = access.pageAccess[card.key]
                 const content = <><span className={`absolute left-0 top-0 h-full w-1.5 ${card.accent}`} /><div className="flex items-start justify-between gap-5"><div><h3 className="text-xl font-semibold text-[#26382f]">{card.title}{!allowed && <span className="ml-2 text-sm font-normal text-[#a5a69d]">（尚無權限）</span>}</h3><p className="mt-3 max-w-md text-sm leading-7 text-[#7b8179]">{card.description}</p></div><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f3eadc] text-lg text-[#a65f36]">{allowed ? '→' : '🔒'}</span></div></>
                 return allowed ? <a key={card.key} href={card.href} className="group relative overflow-hidden rounded-2xl border border-[#ded8cc] bg-[#fffdf8] p-6 no-underline shadow-[0_12px_35px_-28px_rgba(31,41,36,.8)] transition duration-300 hover:-translate-y-1 hover:border-[#b77a45] hover:shadow-[0_22px_45px_-25px_rgba(93,61,34,.28)]">{content}</a> : <div key={card.key} aria-disabled="true" className="relative overflow-hidden rounded-2xl border border-[#e5e1d9] bg-[#f6f4ef] p-6 opacity-70">{content}</div>
               })}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  )
}

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
  const authorization = await authorizeMemberDashboard(ctx)
  if (!authorization.allowed) return {redirect: {destination: authorization.redirect, permanent: false}}
  const {queryOne} = await import('@/lib/db')
  const practice = !!(await queryOne('select duty from nk_lab292.invites where claimed=$1 and not disabled',[authorization.uid]).catch(()=>null))
  return {props: {practice, name: authorization.name, access: authorization.access}}
}
