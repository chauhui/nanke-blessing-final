import {useState,useEffect,useRef} from 'react'
import {Book,Entry,blank,report,types,wallets} from '@/lib/books'
import {call,History,Staff,Table} from './BookTools'
import s from '@/styles/Books.module.css'
type State={book:Book,owner:boolean,history:boolean,role:string,rev:number,copies:{id:string,at:string,kind:string,rev:number}[]}
const fmt=(n:number)=>n.toLocaleString('zh-TW')
const home='我的工作台',daily='日常作帳',reports='帳務與報表',review='收付與覆核',monthEnd='對帳與月結',learn='學習與練習',past='歷史帳務',settings='財務職務管理',backup='備份與紀錄'
const defaults=(m:string):Entry=>({id:'',date:m+'-01',amount:0,type:'奉獻',category:'',via:'現金',note:'',status:'',reason:''})
export default function Books({demo=false,training,exit}:{demo?:boolean,training?:()=>void,exit?:()=>void}){
 const [m,month]=useState(()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'}).slice(0,7))
 const [d,set]=useState<State>(),[tab,page]=useState(home),[msg,say]=useState(''),[e,form]=useState(defaults(m)),[q,search]=useState(''),[cash,c]=useState(''),[bank,b]=useState(''),[ledger,account]=useState(''),[busy,wait]=useState(false)
 const lock=useRef(false),prev=useRef<string[]>([])
 const go=(t:string,back=false)=>{if(!back&&t!==tab)prev.current.push(tab);page(t);search('');say('');b('');c('');window.scrollTo(0,0)}
 const run=async(op='read',extra:object={},auto=false)=>{
 if(lock.current)return
 lock.current=true;if(!auto)wait(true)
 try{
 const r=await call(demo,{op,m,rev:auto||op!=='read'?d?.rev:-1,owner:d?.owner,role:d?.role,history:d?.history,...extra})
 if(r.error){if(op==='read')set(undefined);say(r.error);return}
 if(r.same)return
 if(auto&&d&&role===r.role&&r.history===d.history&&r.owner===d.owner&&tab===daily&&e.id){say('有新進度，請返回收付與覆核重新選取這筆資料。');return}
 if(auto&&d?.role!==r.role){form(defaults(m));go(home)}
 set(r)
 if(op==='read'&&d&&r.rev!==d.rev&&e.id){form(defaults(m));go(review);say('版本已更新，請重新選取要修改的項目。');return}
 if(op==='save'){form(defaults(m));go(review)}
 if(op==='remove'||op==='restore'){form(defaults(m))}
 say(auto?'已收到同工更新。':op==='read'?'':op==='close'?'月份已鎖定。':op==='reconcile'?'對帳完成。':'已儲存至雲端試用帳。')
 }catch{say('連線中斷，請重新整理確認結果，再決定是否重送。')}finally{lock.current=false;if(!auto)wait(false)}
 }
 const tick=useRef(()=>{});tick.current=()=>{if(!document.hidden&&tab!==settings)void run('read',{},true)}
 useEffect(()=>{if(!demo&&location.hash==='#staff')page(settings);void run();const t=setInterval(()=>tick.current(),5000);return()=>clearInterval(t)},[])
 const book=d?.book||blank(),role=d?.role,admin=role==='管理員',pay=admin||role==='出納',audit=admin||role==='會計'
 const r=report(book,m),locked=m<=(book.closed.at(-1)||''),rows=book.rows.filter(z=>z.date.startsWith(m)),pending=rows.filter(z=>z.status!=='已入帳'),checked=!!book.checks[m]
 const button=(t:string,fn:()=>void,active=false)=><button type="button" disabled={busy} className={active?s.active:''} onClick={fn}>{t}</button>
 const menu=(t:string)=><span key={t}>{button(t,()=>go(t),tab===t)}</span>
 const change=(v:Partial<Entry>)=>form({...e,...v})
 const values={cash:cash===''?-1:Number(cash),bank:bank===''?-1:Number(bank)}
 const amounts=<div className={s.grid}><label>現金（元）<input type="number" min="0" value={cash} onChange={ev=>c(ev.target.value)}/></label><label>銀行（元）<input type="number" min="0" value={bank} onChange={ev=>b(ev.target.value)}/></label></div>
 const stats=<div className={s.grid}>{['現金','銀行','本月收入','本月支出','本月餘絀'].map((k,i)=><div key={k}>{k}<strong>{fmt([r.cash,r.bank,r.inc,r.out,r.inc-r.out][i])}</strong></div>)}</div>
 const names=[...new Set(r.all.flatMap(j=>[j.debit,j.credit]).concat(wallets))]
 const selected=names.includes(ledger)?ledger:names[0]
 let balance=(selected==='現金'?book.opening[0]:selected==='銀行'?book.opening[1]:0)
 const changes=r.all.filter(j=>j.debit===selected||j.credit===selected).map(j=>{const n=j.debit===selected?j.amount:-j.amount;balance+=n;return [j.date,j.note,Math.max(0,n),Math.max(0,-n),balance]})
 const total=r.journal.reduce((n,j)=>n+j.amount,0)
 const route=locked?reports:!book.rows.length&&pay?daily:pending.length?review:rows.length?monthEnd:pay?daily:review
 return <main className={s.page}>
 <div className={s.row}>{!demo&&<a href="/member/">← 會友專區</a>}{tab!==home&&button('返回前頁',()=>go(prev.current.pop()||home,true))}{exit&&button('離開練習室',exit)}{button('重新整理',()=>run())}</div>
 <header><small>南科福氣教會　／　財務管理 V3.0</small><h1>{demo?'測試帳':'會員試用帳'}　／　{role||'尚未指派'}</h1><p>僅供模擬，請勿輸入個資或真實帳務。正式帳未開放。{demo?'與會友試用帳分開。':''}</p>
 {role&&<div className={s.row}><input aria-label="帳務月份" type="month" value={m} onChange={ev=>{const v=ev.target.value;if(/^20\d\d-\d\d$/.test(v)){month(v);form(defaults(v));go(home)}}}/>{locked?'已鎖帳':checked?'已對帳':'未結帳'}　版本 {d?.rev}</div>}</header>
 <nav>{role&&[home,...(pay?[daily]:[]),review,reports,monthEnd,past,learn,backup].map(menu)}{d?.owner&&menu(settings)}</nav>
 {msg&&<div className={s.notice} role="status">{msg}</div>}
 {tab===settings&&d?.owner?<Staff back={()=>{go(home);void run()}}/>:!role?<article>{!d?'正在確認權限。若未載入請重新整理或重新登入。':d.owner?'請點「財務職務管理」→「查詢已核准會員」，找到自己的帳號並指定為管理員，就能操作試用帳。':'請洽長老或網站管理員指派財務職務。'}{!demo&&<p><a href="/member/finance/">前往舊版教學與邀請綁定</a></p>}</article>:<>
 {tab===home&&<><article><small>下一步</small><h2>{locked?'本月已結帳':pending.length?'本月有 '+pending.length+' 筆待處理':rows.length?'核對現金和銀行餘額':'開始這個月的工作'}</h2>
 <p>{pay?'先選擇月份，再登錄收支。請款核准後，出納須另按確認付款。':'請依原單核對日期、摘要和金額，有疑問就退回並註明原因。'}{admin?' 管理員可在試用帳獨立完成全部步驟。':''}</p>
 {button('前往'+route,()=>go(route),true)}　{button('看操作教學',()=>go(learn))}</article>
 {admin&&!book.rows.length&&!locked&&<article><h2>首次設定期初餘額</h2><p>第一筆登錄前可設定。若從零開始可略過。</p>{amounts}{button('儲存期初',()=>run('opening',values))}</article>}
 <article><h2>本月概況</h2>{stats}<p>只計已入帳項目。現金和銀行含以前月份結餘。</p>
 {[...new Set(book.rows.map(z=>z.date.slice(0,7)))].sort().map(k=><span key={k}>{button(k+' · 待處理 '+book.rows.filter(z=>z.date.startsWith(k)&&z.status!=='已入帳').length,()=>{month(k);form(defaults(k));go(review)})}</span>)}</article></>}
 {tab===daily&&pay&&<article><h2>{e.id?'修改後重新送審':'這筆錢怎麼來、怎麼用？'}</h2>{locked?'已鎖帳，請切換到下一個月。':<>
 <div className={s.row}>{types.map(t=><span key={t}>{button(t,()=>change({type:t,category:''}),e.type===t)}</span>)}</div>
 <p>{{奉獻:'填寫清點單號或虛構代號。',收入:'例如活動報名費。',支出:'已經付出的費用。',請款:'尚未付款，核准後再由出納確認付款，日期為預定付款日。',轉帳:'帳戶間調撥，不計收入或費用。'}[e.type]}</p>
 <div className={s.grid}><label>日期<input type="date" value={e.date} onChange={v=>change({date:v.target.value})}/></label>
 <label>金額（元）<input type="number" min="1" value={e.amount||''} onChange={v=>change({amount:Number(v.target.value)})}/></label>
 <label>{e.type==='轉帳'?'從哪裡轉出':'收付帳戶'}<select value={e.via} onChange={v=>change({via:v.target.value})}>{wallets.map(k=><option key={k}>{k}</option>)}</select></label>
 {e.type!=='轉帳'&&<label>科目分類<input placeholder="例如主日、文具" maxLength={20} value={e.category} onChange={v=>change({category:v.target.value})}/></label>}</div>
 <label>摘要或單號<input maxLength={80} value={e.note} onChange={v=>change({note:v.target.value})}/></label>
 <p>{e.type==='轉帳'?e.via+' → '+(e.via==='現金'?'銀行':'現金'):e.type}　{fmt(e.amount)} 元</p>
 {button('送出覆核',()=>{if(rows.some(z=>z.id!==e.id&&z.note===e.note&&z.date===e.date&&z.amount===e.amount)&&!confirm('已有相同日期、摘要及金額。仍要送出？'))return;void run('save',{entry:e,id:e.id})},true)}　{button('清空',()=>form(defaults(m)))}</>}</article>}
 {tab===review&&<><article><h2>收付與覆核</h2><input placeholder="搜尋摘要、分類或狀態" value={q} onChange={v=>search(v.target.value)}/><p>{pending.length} 筆待處理。待覆核由會計處理，退回或待付款由出納處理。</p>{pay&&menu(daily)}</article>
 {rows.slice().reverse().filter(z=>[z.type,z.note,z.category,z.status,z.via].join(' ').includes(q)).map(z=>{
 const pending=z.status==='待覆核',act=(op:string)=>run(op,{id:z.id})
 return <article key={z.id}><small>{z.date}　{z.status}</small><h2>{z.note}　{fmt(z.amount)} 元</h2><p>{z.type}／{z.category}　{z.via}　{z.reason}</p>
 {!locked&&<div className={s.row}>{pay&&(pending||z.status==='退回')&&<>{button('修改',()=>{form({...z});go(daily)})}{button('刪除',()=>{if(confirm('刪除這筆試用資料？'))void act('remove')})}</>}
 {pending&&audit&&<>{button('核准',()=>act('approve'),true)}{button('退回',()=>{const reason=prompt('請輸入退回原因');if(reason)void run('reject',{id:z.id,reason})})}</>}
 {z.status==='待付款'&&pay&&button('確認付款',()=>act('pay'),true)}
 {admin&&['已入帳','待付款'].includes(z.status)&&button('撤銷核准',()=>{if(confirm('撤銷後退出報表並轉為退回，繼續？'))void act('void')})}</div>}</article>})}</>}

 {tab===reports&&<><article><h2>本月報表</h2>{stats}{button('列印報表',()=>window.print())}<p>試用報表以新台幣整元計，請款於確認付款後列為支出。未付款請款僅供追蹤。</p></article>
 <article><h2>奉獻明細</h2><Table cols={['奉獻日期','分類','摘要','帳戶','金額']} rows={rows.filter(z=>z.type==='奉獻'&&z.status==='已入帳').map(z=>[z.date,z.category,z.note,z.via,z.amount])}/></article>
 <article><h2>日記帳</h2><Table cols={['日期','摘要','借方','貸方','金額']} rows={r.journal.map(j=>[j.date,j.note,j.debit,j.credit,j.amount])}/><p>借貸各 {fmt(total)} 元</p></article>
 <article><h2>總分類帳</h2><select aria-label="科目" value={selected} onChange={v=>account(v.target.value)}>{names.map(k=><option key={k}>{k}</option>)}</select><p>含截至本月的所有異動。正值為借餘，負值為貸餘。</p><Table cols={['異動日期','摘要','借','貸','餘額']} rows={changes}/><p>期末 {fmt(balance)}</p></article>
 <article><h2>收支餘絀表</h2><Table cols={['本月收支','金額']} rows={[...names.filter(k=>k.includes('／')).map(k=>[k,r.journal.filter(j=>j.debit===k||j.credit===k).reduce((v,j)=>v+j.amount,0)]),['收入合計',r.inc],['支出合計',r.out],['餘絀',r.inc-r.out]]}/></article>
 <article><h2>資產負債表</h2><p>試用帳僅追蹤現金與銀行，未建其他資產和負債科目。</p><Table cols={['期末項目','金額']} rows={[[wallets[0],r.cash],[wallets[1],r.bank],['資產合計',r.cash+r.bank],['負債',0],['期初淨值',r.prior],['本月餘絀',r.inc-r.out],['負債及淨值合計',r.prior+r.inc-r.out]]}/></article></>}
 {tab===monthEnd&&<article><h2>月底核對</h2><p>先逐筆比對下方銀行交易的日期、摘要及金額，再輸入月底的銀行結存與現金盤點。系統檢查餘額，逐筆核對由會計負責。</p>{stats}<p>① 收付未完成 {pending.length} 筆　② {checked?'已核對':'請依模擬盤點表和銀行對帳單輸入金額'}　③ {locked?'已鎖定':'管理員鎖帳'}</p>
 <Table cols={['銀行交易日期','摘要','存入','支出']} rows={r.journal.filter(j=>[j.debit,j.credit].includes('銀行')).map(j=>[j.date,j.note,j.debit==='銀行'?j.amount:0,j.credit==='銀行'?j.amount:0])}/>
 {audit&&!locked&&<>{amounts}<p>現金差額 {cash===''?'—':fmt(Number(cash)-r.cash)}　銀行差額 {bank===''?'—':fmt(Number(bank)-r.bank)}</p>{button('確認對帳',()=>run('reconcile',values))}　{admin&&checked&&button('鎖定本月',()=>{if(confirm('鎖定 '+m+' 及以前月份，不能再修改。確定？'))void run('close')},true)}</>}</article>}
 {tab===past&&(d?.history&&!demo?<History/>:<article>真實歷史資料未開放。須使用另獲歷史查詢授權的會員帳號及本機舊檔。</article>)}
 {tab===backup&&<article><h2>異動紀錄</h2>{admin&&<><p>每次變更前保存快照。還原會取代目前試用帳，並保留還原前副本。不能跨越鎖帳狀態。</p>{button('立即備份',()=>run('snapshot'))}
 <details><summary>查看試用帳快照</summary>{d?.copies.map(t=><p key={t.id}>{t.kind}　{new Date(t.at).toLocaleString('zh-TW')}　版本 {t.rev}　{button('還原 #'+t.id,()=>{if(confirm('還原到版本 '+t.rev+'？'))void run('restore',{copy:t.id})})}</p>)}</details></>}
 {book.events.map((v,i)=><p key={i}>{v}</p>)}</article>}
 {tab===learn&&<article><h2>第一次使用</h2><p>管理員可自己操作全部流程。請以虛構金額練習。</p><p>出納　選日常作帳 → 奉獻 → 現金 3,600 元 → 摘要填「清點 A01」→ 送出覆核。</p>
 <p>會計　在收付與覆核找到 A01，確認金額後核准。若有誤，填寫原因退回，出納修改後重新送審。</p>
 <p>出納　選轉帳，從現金轉出 3,000 元。核准後，若期初為零，應剩現金 600 元、銀行 3,000 元。</p>
 <p>會計　檢查報表、核對銀行逐筆明細與期末餘額。管理員先備份再鎖帳。</p>
 {training?button('開啟原有 18 步、全年練習及指南',training,true):<a href="/member/finance/">進入 V2.9.2 教學及同工指南（保留原邀請及驗證）</a>}<p>更早的教材與原帳留在原電腦下載資料夾 NKBBC-V2.9.1，請以 Start.cmd 開啟。</p></article>}
 </>}</main>
}
