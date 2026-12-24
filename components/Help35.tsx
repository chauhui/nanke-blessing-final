import {useEffect,useState} from 'react'
import {display,options} from '@/lib/accounts34'
import type {Book,Entry} from '@/lib/books'
import {call} from './BookTools'
import {label} from './FinanceRoles'
import s from '@/styles/Books.module.css'

const examples:Record<string,string>={
 '4102-A':'清點單上特別註明十一或什一的奉獻。','4102-B':'例行主日聚會的奉獻，例如清點單上的主日奉獻。','4102-C':'捐款人指明要用於急難救助或慈惠關懷。','4102-D':'已指定其他特定用途，例如指定事工。先確認有沒有專屬科目。','4102-E':'經會計確認屬其他奉獻，例如未歸入前四類的捐款。','7040':'銀行付給教會的存款利息，不含一般匯款。',
 '5508-A':'用掉的辦公文具，例如原子筆、影印紙、筆記本。','5522':'保險費，例如場地或活動保險。','5506-A':'租用場地或辦公室的租金，請核對租約。','5514-A':'郵資或通訊費，例如掛號郵資、電話費。',
 '5550-A':'交通費，例如車票。原表有 A、B 兩種，先向會計確認適用代碼。','5550-B':'交通費，例如車票。無法從金額判斷 A 或 B，請交會計。','5536':'113 年曾用的零星物品購置，例如小型工具，先確認是否沿用。','5536-A':'採購小型物品，例如工具。大額設備須先確認是否列資產。','5538-A':'教育訓練支出，例如課程費，A、E 分類請依核定用途。','5538-E':'教育訓練支出，例如研習費，E 的適用範圍請洽會計。','5545-A':'支付服務報酬，例如委託專人提供服務。',
 '5400-A':'薪資，例如同工月薪，須依核准薪資表代碼。','5400-B':'薪資表列為 B 的支出，另見 5401-A，請先確認年度。','5401-A':'115 年部分報表使用的薪資 B 代碼，請核對定稿。','5620-A':'其他費用 A，歷史帳主要用於聚會餐費與小組活動補助；其他用途須附原因。','5620-B':'其他費用 B，請依核定明細使用，不確定就交會計。','6120':'教會對外捐贈，例如捐給其他公益團體。','6570':'按決議保留款項作基金，例如年度提撥，先請會計確認。'
}
const rules:[RegExp,string[]][]=[
 [/主日/,['4102-B']],[/十一|什一/,['4102-A']],[/慈惠|急難|關懷/,['4102-C']],[/指定/,['4102-D']],[/利息|存款息/,['7040']],
 [/文具|筆記本|原子筆|影印紙|紙張/,['5508-A']],[/房租|租金|場租/,['5506-A']],[/郵資|郵票|電話費|掛號|電信/,['5514-A']],
 [/交通|車票|高鐵|車資/,['5550-A','5550-B']],[/薪資|月薪/,['5400-A','5400-B','5401-A']],[/研習|訓練/,['5538-A','5538-E']],[/工具|雜項購置/,['5536','5536-A']],[/勞務|服務報酬/,['5545-A']],[/捐贈/,['6120']],[/提撥/,['6570']]
]
export function Suggest({e,change}:{e:Entry,change:(v:Partial<Entry>)=>void}){
 const [term,set]=useState('')
 const items=options(e.type)
 const query=term.trim()||e.note
 const hits=[...new Set(rules.flatMap(([r,ids])=>r.test(query)?ids:[]))].filter(k=>items.includes(k))
 return <div style={{marginTop:12}}>
 <label>用途找科目（選填）<input value={term} onChange={ev=>set(ev.target.value)} placeholder={e.type==='奉獻'?'例如主日、十一、慈惠':e.type==='收入'?'例如存款利息':'例如筆記本、郵資或車票'}/></label>
 {hits.length>0?<><p>{hits.length===1?'依用途或摘要建議，請核對原單後選用。':'可能有多個科目，無法判斷請選「不確定，交會計確認」。'}</p><div className={s.row}>{hits.map(k=><button type="button" key={k} onClick={()=>change({category:k})}>選用{display(k)}</button>)}</div></>:term&&<p>尚無符合的科目，請核對交易種類或交會計確認。</p>}
 {items.includes(e.category)&&<p className={s.notice}>{display(e.category)}　{examples[e.category]}</p>}
 <details><summary>查看這類單據的科目說明</summary>{items.map(k=><p key={k}><b>{display(k)}</b>　{examples[k]}</p>)}</details></div>
}

export function invoice(date:string,n:number){
 const surface=document.createElement('canvas')
 surface.width=820;surface.height=420
 const g=surface.getContext('2d')!
 g.fillStyle='#fffaf0';g.fillRect(0,0,820,420)
 g.fillStyle='#204237';g.font='bold 38px sans-serif';g.fillText('練習文具行　／　模擬發票',40,65)
 g.font='26px sans-serif'
 ;['FA-0604　　原請款 C04　　'+date,'文具用品　'+(n===480?'筆記本 4 本 × 120 元':'筆記本及原子筆一批'),'合計新台幣 '+n.toLocaleString()+' 元','僅限教學　·　不得報帳'].forEach((v,i)=>g.fillText(v,40,145+70*i))
 return surface.toDataURL('image/jpeg',0.8)
}

const work:Record<string,string[]>={
 出納:['兩人核對清點單，逐筆送出','檢查退回與待付款，原單補件','核對實點金額，交會計盤點表'],
 會計:['核對原始憑證與科目','確認補件與付款結果','核對銀行及現金，交主管月報'],
 管理員:['確認期初及分工','查核差異與報表','驗證備份，確認對帳後才鎖帳']
}
export function Desk({role,month,book,actor,rev,demo}:{role:string,month:string,book:Book,actor:string,rev:number,demo:boolean}){
 const rows=book.rows.filter(z=>z.date.startsWith(month)),todo=rows.filter(z=>z.status!=='已入帳')
 const count=(state:string)=>todo.filter(z=>z.status===state).length
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'})
 const key=['desk35',actor,role,month,today].join('.')
 const [flags,mark]=useState<boolean[]>([]),[err,say]=useState('')
 useEffect(()=>{try{mark(JSON.parse(localStorage.getItem(key)||'[]'))}catch{mark([])}},[key])
 const waiting=count('待覆核'),returns=count('退回'),pay=count('待付款')
 const handoff=[returns?'出納補件 '+returns+' 筆':'',waiting?'會計覆核 '+waiting+' 筆':'',pay?'出納付款 '+pay+' 筆':''].filter(Boolean).join('　')
 return <article><small>今日工作台　／　{today}</small><p>工作台依你的職務彙整今天要處理的單據與交接清單：先看哪幾筆在等你，再依清單逐項完成並勾選。勾選只記在這台裝置，不會更動帳本。</p><p>先看哪些單據在等你處理，再核對下方清單。從「下一步」進入作帳頁面。</p><h2>{book.closed.includes(month)?'已鎖帳，請確認留存紀錄':handoff||(!rows.length?'出納可開始登錄':book.checks[month]?'已對帳，交主管驗證備份及鎖帳':'待會計核對現金與銀行')}</h2>
 <p>{label(role)}清單　{flags.filter(Boolean).length} / 3　·　只記本裝置，勾選不會更動帳冊。</p>
 {work[role].map((task,i)=><label key={i} style={{display:'flex',alignItems:'center',gap:10}}><input type="checkbox" checked={!!flags[i]} onChange={e=>{const f=work[role].map((_,j)=>i===j?e.target.checked:!!flags[j]);mark(f);try{localStorage.setItem(key,JSON.stringify(f))}catch{say('此裝置無法保存勾選。')}}}/>{task}</label>)}
 <p>{err}</p></article>
}
export function Acceptance({role,month,demo,rev}:{role:string,month:string,demo:boolean,rev:number}){
 const [device,choose]=useState(''),[msg,say]=useState(''),[checks,set]=useState<string[]>([]),[busy,lock]=useState(false)
 async function submit(result=''){
 lock(true)
 try{const r=await call(demo,{op:'accept35',role,m:month,rev,device,result});if(r.error)say(r.error);else{set(r.checks);say(result?'本次回報已記錄。':'已更新回報。')}}catch{say('未確認回報。請更新紀錄後再決定是否重送。')}finally{lock(false)}
 }
 return <details onToggle={e=>{if(e.currentTarget.open)void submit()}}><summary>三人跨裝置驗收</summary>
 <p>三位同工各用不同帳號。請確認相同入口、月份及版本。從六月合練單據包完成自己負責的部分，再換裝置重新登入，核對單號、餘額與版本。</p>
 <p>目前版本 {rev}。每種裝置請分別回報，待協助時請記下卡住的畫面。這裡只記錄個人回報，不會啟用正式帳。</p>
 <div className={s.row}><select aria-label="驗收裝置" value={device} onChange={e=>choose(e.target.value)}><option value="">選擇目前裝置</option><option>電腦</option><option>手機</option></select>
 {['自行完成','需要協助'].map(v=><button disabled={busy||!device} key={v} onClick={()=>void submit(v)}>{v}</button>)}<button disabled={busy} onClick={()=>void submit()}>更新回報</button></div>
 <p role="status">{msg}</p>{checks.map((v,i)=><p key={i}>{v}</p>)}</details>
}