import {Desk,invoice} from './Help35'
import {Category,Approval,Submission,Slip} from './Smart34'
import {display,summary} from '@/lib/accounts34'
import {Course,type Lab} from './Course33'
import Archive33 from './Archive33'
import {scenario,attempt} from '@/lib/lesson33'
import Learning from './Learning32'
import {Info32,Tracking,Compare} from './Work32'
import {extra,isSplit,starts} from '@/lib/work32'
import {Split,BankReview,Reports,Annual} from './Journal31'
import {title,type Line,sum} from '@/lib/ledger31'
import {label} from './FinanceRoles'
import {useState,useEffect,useRef} from 'react'
import {Book,Entry,blank,report,types,wallets} from '@/lib/books'
import {call,Table,Sheet,PrintStyle} from './BookTools'
import s from '@/styles/Books.module.css'
type State={actor:string,duties:string[],book:Book,owner:boolean,history:boolean,role:string,rev:number,copies:{id:string,at:string,kind:string,rev:number}[]}
const fmt=(n:number)=>n.toLocaleString('zh-TW')
const tracking='往來追蹤',home='今日工作',daily='日常作帳',reports='帳務與報表',review='收付與覆核',monthEnd='對帳與月結',learn='學習與練習',past='歷史帳務',backup='備份與紀錄',bureau='社會局送件'
const defaults=(m:string):Entry=>({id:'',date:m+'-01',amount:0,type:'奉獻',category:'',via:'現金',note:'',status:'',reason:''})
export default function Books({demo=false,training,exit,lab}:{lab?:Lab,demo?:boolean,training?:()=>void,exit?:()=>void}){
 const [cycle,reset]=useState(0),[offline,disconnect]=useState(false),[uncertain,check]=useState(false)
 useEffect(()=>{const sync=()=>disconnect(!navigator.onLine);sync();window.addEventListener('offline',sync);window.addEventListener('online',sync);return()=>{window.removeEventListener('offline',sync);window.removeEventListener('online',sync)}},[])
 const [pos,practice]=useState<number>(),[extras,moreLessons]=useState(false)
 const [help,hints]=useState(false),[count,enter]=useState(''),[passed,pass]=useState(false)
 const [seed]=useState(()=>lab?scenario(lab.role,lab.pos):null)
 const first=useRef(true)
 const [attached,attach]=useState(false)
 const [m,month]=useState(()=>lab?'2026-06':new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'}).slice(0,7))
 const [d,set]=useState<State|undefined>(()=>seed&&lab?{book:seed.book,role:lab.role,actor:lab.role,owner:false,duties:[lab.role],history:false,rev:lab.pos,copies:seed.t.op==='verify'?[{id:'1',kind:'模擬備份',rev:lab.pos,at:new Date().toISOString()}]:[]}:undefined),[tab,page]=useState(seed&&seed.phase<2?seed.t.tab:home),[msg,say]=useState(''),[e,form]=useState(defaults(m)),[q,search]=useState(''),[reason,setReason]=useState<{kind:string,id?:string,text:string}|null>(null),[cash,c]=useState(''),[bank,b]=useState(''),[ledger,account]=useState(''),[busy,wait]=useState(false)
 const [base,initial]=useState<Line[]>([])
 const lock=useRef(false),poll=useRef<symbol|null>(null),prev=useRef<{tab:string,m:string,q:string,y:number}[]>([])
 const [other,compare]=useState<Book>(),[more,expand]=useState(false)
 const go=(t:string,back=false)=>{if(!back&&t!==tab)prev.current.push({tab,m,q,y:window.scrollY})
 const old=back?prev.current.pop():undefined
 if(old&&old.m!==m){month(old.m);form(defaults(old.m))}
 page(old?.tab||t);search(old?.q||'');say('');b('');c('');compare(undefined);requestAnimationFrame(()=>window.scrollTo(0,old?.y||0))}
 useEffect(()=>{
 function back(event:Event){
 if(pos!==undefined&&!lab){if(!event.defaultPrevented)event.preventDefault();practice(undefined);return}
 if(tab===learn&&extras){event.preventDefault();moreLessons(false);return}
 if(tab!==home||prev.current.length){event.preventDefault();go(home,true)}
 }
 function warn(evt:BeforeUnloadEvent){if(e.amount||e.note||e.picture){evt.preventDefault();evt.returnValue=''}}
 window.addEventListener('books-back',back);window.addEventListener('beforeunload',warn)
 return ()=>{window.removeEventListener('books-back',back);window.removeEventListener('beforeunload',warn)}
 })
 const [syncing,notify]=useState('')
 const pendingWrite=useRef<{ticket:string,role:string,rev:number,op:string}|null>(null)
 async function timed(body:object,ms=12000){
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),ms)
 try{return await call(demo,body,controller.signal)}finally{clearTimeout(timer)}
 }
 async function resolveWrite(){
 const w=pendingWrite.current!
 notify('正在向雲端確認本次送出結果，請不要重送。')
 for(const delay of [0,1200,3000]){
 if(delay)await new Promise(ok=>setTimeout(ok,delay))
 try{
 const h=await timed({...w,op:'receipt'},7000)
 if(h.expired)return
 if(h.error||!h.received)continue
 notify('雲端已儲存，正在更新畫面。')
 const fresh=await timed({op:'read',role:w.role,rev:-1})
 if(fresh.expired)return
 if(fresh.error||fresh.rev<w.rev+1)continue
 set(fresh);check(false);pendingWrite.current=null
 if(w.op==='save'){form(defaults(m));attach(false);go(review)}
 if(w.op==='remove'||w.op==='restore')form(defaults(m))
 say('已自動確認儲存成功，無須重送。');return
 }catch{}
 }
 check(true);say('尚未確認結果。連線恢復後請重新整理並核對原單。')
 }
 const run=async(op='read',extra:object={},auto=false)=>{
 if(offline||!navigator.onLine||uncertain&&(auto||op!=='read'))return
 if(lab&&seed){
 if(op==='read'||lock.current||passed)return
 lock.current=true;wait(true)
 try{
 const copy=attempt(seed.book,seed.t,op,extra)
 await lab.finish()
 set(v=>v&&({...v,book:copy}));form(defaults(m));say('');pass(true)
 }catch(err){say(err instanceof Error?err.message:'未儲存進度，請檢查連線。')}
 finally{wait(false);lock.current=false;window.scrollTo(0,0)}
 return
 }
 if(lock.current||(auto&&poll.current))return
 // A foreground action supersedes any in-flight poll. The server checks the submitted revision.
 const ticket=auto?Symbol():null
 poll.current=ticket
 if(!auto){lock.current=true;wait(true)}
 try{
 const writing=!['read','verify','compare'].includes(op)
 const receipt=writing&&d?{op,ticket:crypto.randomUUID(),role:d.role,rev:d.rev}:null
 if(receipt){pendingWrite.current=receipt;notify('正在儲存，請勿重複送出。')}
 const r=await timed({op,m,ticket:receipt?.ticket,rev:auto||op!=='read'?d?.rev:-1,owner:d?.owner,duties:d?.duties,role:d?.role||new URLSearchParams(location.search).get('duty'),history:d?.history,...extra},op==='mirror'?45000:writing?20000:12000)
 if(receipt)pendingWrite.current=null
 if(auto&&poll.current!==ticket)return
 if(r.error){if(op==='read')set(undefined);say(/[\u4e00-\u9fff]/.test(r.error)?r.error:'操作未完成，請重新整理後再試；若持續發生請通知管理員。');return}
 if(r.same)return
 if(r.other){compare(r.other);say('已載入比較資料。');return}
 if(r.verified){say((r.remote?'異地':'資料庫')+'副本隔離還原及逐欄比對通過。');return}
 if(auto&&d&&role===r.role&&r.history===d.history&&r.owner===d.owner&&tab===daily&&e.id){say('有新進度，請返回收付與覆核重新選取這筆資料。');return}
 if(auto&&d?.role!==r.role){form(defaults(m));go(home)}
 if(first.current&&r.role){first.current=false;if(r.course<18)page(learn)}
 set(v=>({...r,copies:r.copies??v?.copies??[]}))
 if(!auto&&op==='read'&&uncertain){pendingWrite.current=null;check(false);go(review);say('已更新，請先核對單號與金額，避免重送。');if(e.id)form(defaults(m));return}
 if(op==='read'&&d&&r.rev!==d.rev&&e.id){form(defaults(m));go(review);say('版本已更新，請重新選取要修改的項目。');return}
 if(op==='save'){attach(false);form(defaults(m));go(review)}
 if(op==='remove'||op==='restore'){form(defaults(m))}
 say(auto?'已收到同工更新。':op==='read'?'':op==='close'?'月份已鎖定。':op==='reconcile'?'對帳完成。':'已儲存至雲端。')
 }catch{if(!auto&&pendingWrite.current){await resolveWrite();return}if(!auto||poll.current===ticket)say('連線中斷，請重新整理確認結果，再決定是否重送。')}finally{if(!auto){notify('');lock.current=false;wait(false)}else if(poll.current===ticket)poll.current=null}
 }
 const tick=useRef(()=>{});tick.current=()=>{if(!document.hidden)void run('read',{},true)}
 useEffect(()=>{if(lab)return;void run();const refresh=()=>tick.current();const t=setInterval(refresh,1500);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);return()=>{clearInterval(t);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)}},[])
 const book=d?.book||blank(),role=d?.role,admin=role==='管理員',pay=admin||role==='出納',audit=admin||role==='會計'
 const r=report(book,m),locked=m<=(book.closed.at(-1)||''),rows=book.rows.filter(z=>z.date.startsWith(m)),pending=rows.filter(z=>z.status!=='已入帳'),checked=!!book.checks[m]
 const button=(t:string,fn:()=>void,active=false)=><button type="button" disabled={busy} className={active?s.active:''} onClick={fn}>{t}</button>
 const menu=(t:string)=><span key={t}>{button(t,()=>lab&&t===learn?lab.leave():go(t),tab===t)}</span>
 const change=(v:Partial<Entry>)=>{
 if(v.picture==='')attach(false)
 if(v.type&&v.type!==e.type&&(e.amount||e.picture)&&!confirm('切換種類會清除本筆內容，確定切換？'))return
 const next={...e,...v}
 if(v.type&&v.type!==e.type){Object.assign(next,defaults(m),{type:v.type,date:e.date,via:v.via,party:'',ref:'',picture:'',occurred:'',paid:'',settled:'',due:'',source:'',items:undefined,id:e.id});attach(false)}
 if(v.note===undefined&&(!e.note||e.note===summary(e.type,e.category,e.date,e.via,e.dest)||v.type&&v.type!==e.type))next.note=summary(next.type,next.category,next.date,next.via,next.dest)
 form(next)
 }
 const values={cash:cash===''?-1:Number(cash),bank:bank===''?-1:Number(bank)}
 const amounts=<div className={s.grid}><label>現金（元）<input type="number" min="0" value={cash} onChange={ev=>c(ev.target.value)}/></label><label>銀行（元）<input type="number" min="0" value={bank} onChange={ev=>b(ev.target.value)}/></label></div>
 const stats=<div className={s.grid}>{['現金','一般銀行','建堂專戶','本月收入','本月支出','本月餘絀'].map((k,i)=><div key={k}>{k}<strong>{fmt([r.cash,r.bank,r.special,r.inc,r.out,r.inc-r.out][i])}</strong></div>)}</div>
 const returned=rows.find(z=>z.type==='請款'&&z.status==='退回'&&z.amount===480&&z.date.endsWith('-06-04')&&z.ref?.trim().toUpperCase()==='C04')
 const route=locked?reports:!book.rows.length&&pay?daily:pending.length?review:rows.length?monthEnd:pay?daily:review
 useEffect(()=>{if(lab){const id=requestAnimationFrame(()=>document.getElementById('lesson33')?.scrollIntoView({block:'start'}));return()=>cancelAnimationFrame(id)}},[!!lab,passed,tab])
 const target=seed?.t
 const show=seed&&(seed.phase===0||help)
 useEffect(()=>{
 if(!target||!show||passed)return
 const nodes=Array.from(document.querySelectorAll<HTMLElement>('main article button,main article input,main article textarea,main article select,main article summary,main nav button'))
 const marks=nodes.filter(el=>{
 const text=el.textContent?.trim()
 if(tab!==target.tab&&!(target.op==='save'&&e.id))return text===target.tab
 if(target.op==='save'&&(!target.fields.entry.note.includes('已補')||e.id)){
 if(el.tagName==='BUTTON')return text===target.fields.entry.type||['送出覆核','確認送出','附上模擬發票'].includes(text||'')
 return /入帳日期|金額（元）|科目分類|原始憑證編號|收付帳戶|從哪裡轉出/.test(el.closest('label')?.textContent||'')
 }
 if(target.op==='approve'&&el.matches('select,input'))return true
 if(target.op==='verify'&&el.tagName==='SUMMARY')return true
 if(['count','opening','reconcile'].includes(target.op)&&el.matches('input:not([type=file]),textarea'))return true
 return text===target.button
 })
 for(const el of marks)el.style.outline='3px solid #d68c34'
 return()=>{for(const el of marks)el.style.removeProperty('outline')}
 },[tab,e.id,e.type,show,passed,target])
 if(pos!==undefined&&!lab&&role)return <Books key={role+pos+'-'+cycle} demo={demo} lab={{role,pos,restart:()=>{practice(0);reset(v=>v+1);window.scrollTo(0,0)},leave:()=>{practice(undefined);window.scrollTo(0,0)},finish:async()=>{
 const r=await call(demo,{op:'study',role,track:0,pos,next:pos+1,sim:true})
 if(r.error||r.pos!==pos+1)throw Error(r.error||'進度未保存，請重試。')
 },advance:()=>{practice((pos+1)%6?pos+1:undefined);window.scrollTo(0,0)}}}/>
 if(tab===learn&&role&&extras&&!lab)return <main className={s.page}>
 <div style={{maxWidth:760,margin:'0 auto 15px'}}>{button('返回實境教學',()=>moreLessons(false))}</div>
 <Learning key={role} role={role} demo={demo} go={go} training={training}/>
 </main>
 const reasonBox=(kind:string,id:string|undefined,label:string,hint:string,send:(text:string)=>void)=>
  reason?.kind===kind&&reason.id===id?<span><label>{label}<input autoFocus value={reason.text} placeholder={hint} onChange={v=>setReason({kind,id,text:v.target.value})}/></label>{button('確認送出',()=>{if(reason.text.trim()){send(reason.text.trim());setReason(null)}})}{button('取消',()=>setReason(null))}</span>
  :button(label.replace(/（.*）/,''),()=>setReason({kind,id,text:''}))
 return <main className={s.page}><PrintStyle/>
 <div className={s.row+' no-print'}>{lab&&<>{button('離開個人練習',lab.leave)}{button('從頭開始',async()=>{
 if(lock.current||offline||!confirm('只清除自己目前職務的實境教學進度，回到第一階段第一步？共用帳及其他教材不受影響。'))return
 lock.current=true;wait(true)
 try{const r=await call(demo,{op:'study',role:lab.role,track:0,sim:true,pos:lab.pos+(passed?1:0),next:0});if(r.error)say(r.error);else lab.restart()}catch{say('未確認重設，請重新開啟課程。')}finally{lock.current=false;wait(false)}
 })}</>}{!demo&&!lab&&<a href="/member/">← 會友專區</a>}{tab!==home&&button('回今日工作',()=>go(home))}{exit&&button('登出',exit)}{!lab&&button('重新整理',()=>run())}</div>
 <header className="no-print"><small>南科福氣教會　／　財務管理 V3.6</small><h1>{lab?'個人實境練習':'財務帳務'}　／　{role?label(role)+'面板':'尚未指派'}</h1>
 {role&&<div className={s.row}><input disabled={!!lab} aria-label="帳務月份" type="month" value={m} onChange={ev=>{const v=ev.target.value;if(/^20\d\d-\d\d$/.test(v)){if((e.note||e.amount)&&!confirm('更換月份會清除尚未送出的內容。仍要切換？'))return;month(v);form(defaults(v));go(home)}}}/>{locked?'已鎖帳':checked?'已對帳':'未結帳'}　版本 {d?.rev}</div>}</header>
 {d&&d.duties?.length>1&&<div className={s.row+' no-print'}>切換兼任職務　{d.duties.map(v=><a key={v} href={'/member/books/?duty='+encodeURIComponent(v)}>{label(v)}</a>)}</div>}
 {role&&<p className="no-print">財務管理　›　{label(role)}　›　{tab}</p>}
 <nav>{role&&[learn,home,...(pay?[daily]:[]),review,tracking,reports,bureau,monthEnd,past,backup].map(menu)}</nav>

 {lab&&seed&&<article id="lesson33" style={{scrollMarginTop:115,borderLeft:'5px solid #ba742b'}}><small>第 {seed.phase+1} 階段　·　第 {lab.pos%6+1} / 6 步　·　個人模擬，不寫入共用帳</small>
 {passed?<><h2>{seed.t.button}完成</h2><p>{lab.pos%6===5?'本階段已完成，交接紀錄已模擬。':'本步已保存，下一步會接續其他同工的處理結果。'}</p>{button(lab.pos%6===5?'完成本階段':'下一步',lab.advance,true)}</>:<>
 <Slip task={seed.t} phase={seed.phase}/>{seed.t.id&&<p>{seed.t.data}</p>}{show&&<p>請到「{seed.t.tab}」。{seed.t.hint} 深綠色外框是要操作的位置。</p>}
 {seed.phase!==0&&button(help?'收起提示':'看提示',()=>hints(!help))}
 <details><summary>看操作示範</summary><p>① 點上方「{seed.t.tab}」</p><p>② {seed.t.hint}</p><p>③ 按「{seed.t.button}」{seed.t.button==='修改'?'，修改摘要後按送出覆核':''}，看到完成提示後往下一步。</p>{seed.phase!==2&&<button type='button' onClick={()=>{const t=seed.t;if(tab!==t.tab)go(t.tab);hints(true);if(t.op==='save'){const row=seed.book.rows.find(z=>z.id===t.id);if(row)page(daily);form({...defaults(m),...row,...t.fields.entry})}else if(t.op==='opening'||t.op==='reconcile'){b(String(t.fields.bank));c(String(t.fields.cash))}else if(t.op==='count')enter(String(t.fields.amount));say('示範已定位，請自行核對後操作。')}}>示範填寫或定位到操作頁</button>}</details></>}</article>}
 {(offline||uncertain)&&<div className={s.notice} role="alert">{offline?'目前離線，無法送出。請保留本頁，恢復連線後核對進度。':'送出結果尚未確認，請按「重新整理」核對單號，勿重複送出。'}</div>}
 {(e.amount||e.note||e.picture)?<p role="status">本頁有未送出的資料，關閉或重載可能遺失。</p>:null}
 {syncing&&<div style={{position:"sticky",top:100,zIndex:5}} className={s.notice} role="status">{syncing}</div>}
 {msg&&<div className={s.notice} role="status">{msg}</div>}
 {!role?<article>{!d?'正在確認權限。若未載入請重新整理或重新登入。':d.owner?'請到網站管理的會員審核頁勾選需要的兼任職務。':'請洽網站管理員指派財務職務。'}</article>:<>
 {tab===learn&&!lab&&<Course role={role} demo={demo} start={n=>{practice(n);window.scrollTo(0,0)}} leave={()=>go(home)} extras={()=>moreLessons(true)}/>}
 {tab===tracking&&<Tracking book={book}/>}
 {tab===home&&<>{!lab&&d&&<Desk key={d.actor+role+m} role={role} month={m} actor={d.actor} demo={demo} rev={d.rev} book={book}/>}<article><small>今日待辦 · {label(role)}</small><p>{pay?'退回 '+pending.filter(z=>z.status==='退回').length+' 筆，待付款 '+pending.filter(z=>z.status==='待付款').length+' 筆。':''}{audit?'待覆核 '+pending.filter(z=>z.status==='待覆核'&&z.maker!==d?.actor&&!z.makers?.includes(d?.actor||'')).length+' 筆。':''}{admin?'請檢查備份與月結。':''}</p>
 {r.cash<2000&&<p className={s.notice}>零用金低於 2,000 元，請先盤點再撥補。</p>}<small>下一步</small><h2>{locked?'本月已結帳':pending.length?'本月有 '+pending.length+' 筆待處理':rows.length?'核對現金和銀行餘額':'開始這個月的工作'}</h2>
 <p>{pay?'先選擇月份，再登錄收支。請款核准後，出納須另按確認付款。':'請依原單核對日期、摘要和金額，有疑問就退回並註明原因。'}{admin?' 請以不同帳號分工作帳及覆核。':''}</p>
 {button('前往'+route,()=>go(route),true)}</article>
 {admin&&!book.rows.length&&!locked&&<article><h2>首次設定期初餘額</h2><p>第一筆登錄前可設定。若從零開始可略過。</p>{amounts}{button('儲存期初',()=>run('opening',values))}
 <details><summary>進階期初 · 基金、應收付和固定資產</summary>以選定月份為起始，請填全數期初科目。<Split items={base} onChange={initial}/>{button('儲存完整期初',()=>run('opening',{initial:base,bank:0,cash:0}))}</details></article>}
 <article><h2>本月概況</h2>{stats}<p>只計已入帳項目。現金和銀行含以前月份結餘。</p>
 {[...new Set(book.rows.map(z=>z.date.slice(0,7)))].sort().map(k=><span key={k}>{button(k+' · 待處理 '+book.rows.filter(z=>z.date.startsWith(k)&&z.status!=='已入帳').length,()=>{month(k);form(defaults(k));go(review)})}</span>)}</article></>}
 {tab===daily&&pay&&<article><h2>{e.id?'修改後重新送審':'這筆錢怎麼來、怎麼用？'}</h2>{locked?'已鎖帳，請切換到下一個月。':<>
 <div className={s.row}>{button(more?'收合進階':'更多 · 代墊、撥補、預支、借款、調整',()=>expand(!more))}{[...types,'複合傳票',...(more?extra:[])].map(t=><span key={t}>{button(t,()=>change({type:t,via:t==='零用金撥補'?'銀行':e.via,category:'',source:'',party:'',items:undefined}),e.type===t)}</span>)}</div>
 <p>{{複合傳票:'同張單據有多個科目、基金或應收付時使用。',奉獻:'填寫清點單號；無單號請在摘要寫清點日期與場次。',收入:'請依原始資料分類，無合適項目須先交會計查明。',支出:'已經付出的費用。',請款:'尚未付款，核准後再由出納確認付款，日期為預定付款日。',轉帳:'帳戶間調撥，不計收入或費用。'}[e.type]|| (e.type==='調整傳票'?'連結原單，以本月複合分錄記錄差額，摘要寫明調整原因。':e.type==='零用金撥補'?'銀行轉入現金，不計支出。':'依原始單據填寫，至往來追蹤檢查餘額。')}</p>
 <div className={s.grid}><label>入帳日期（必填，照單據日期）<input aria-label="入帳日期" type="date" value={e.date} onChange={v=>change({date:v.target.value})}/></label>
 {!isSplit(e.type)&&<><label>金額（元）（必填，填合計）<input aria-label="金額（元）" type="number" min="1" value={e.amount||''} onChange={v=>change({amount:Number(v.target.value)})}/></label>
 {!['同工代墊','預支核銷','零用金撥補'].includes(e.type)&&<label>{e.type==='轉帳'?'從哪裡轉出':'收付帳戶'}（必選）<select aria-label={e.type==='轉帳'?'從哪裡轉出':'收付帳戶'} value={e.via} onChange={v=>change({via:v.target.value})}>{wallets.map(k=><option key={k}>{k}</option>)}</select></label>}{e.type==='轉帳'&&<label>轉入哪裡（必選）<select aria-label="轉入帳戶" value={e.dest||(e.via==='現金'?'銀行':'現金')} onChange={v=>change({dest:v.target.value})}>{wallets.filter(k=>k!==e.via).map(k=><option key={k}>{k}</option>)}</select></label>}
 <Category e={e} change={change}/></>}</div>
 {isSplit(e.type)&&<Split items={e.items||[]} onChange={items=>change({items,amount:sum(items)})}/>}
 <Info32 book={book} e={e} change={change}/>
 {target?.op==='save'&&e.id&&<button className={s.active} disabled={attached} onClick={()=>{change({picture:invoice(e.date,e.amount),...(lab?{digest:'lab-invoice'}:{})});attach(true)}}>{attached?'已附發票 FA-0604':'附上模擬發票'}</button>}
 <p>系統單號（自動）　{e.serial||'送出後產生，與原始憑證編號不同'}</p>
 <label>中文摘要（自動，可修改）<input aria-label="中文摘要" placeholder={summary(e.type,e.category,e.date,e.via,e.dest)} maxLength={80} value={e.note} onChange={v=>change({note:v.target.value})}/><span>一句話描述用途。單號請填在原始憑證編號欄。</span></label>
 <p>{e.type==='轉帳'?e.via+' → '+(e.dest||(e.via==='現金'?'銀行':'現金')):e.type}　{fmt(e.amount)} 元</p>
 {e.via==='現金'&&['支出','請款'].includes(e.type)&&e.amount>r.cash&&<p className={s.notice}>現金不足，若由同工先付請用「同工代墊」。</p>}
 <Submission key={e.type+e.id} e={e} rows={book.rows} disabled={busy||offline||uncertain} lab={!!lab} expected={target} attached={attached} clear={()=>{form(defaults(m));attach(false)}} send={entry=>{if(rows.some(z=>z.id!==entry.id&&z.type===entry.type&&z.date===entry.date&&z.amount===entry.amount)&&!confirm('已有相同日期、種類及金額，可能重複。請先核對單號。確定是不同單據才送出。'))return;void run('save',{entry,id:entry.id,attached})}}/></>}</article>}
 {tab===review&&<><article><h2>收付與覆核</h2><label>搜尋（選填）<input placeholder="輸入摘要、分類或狀態關鍵字" value={q} onChange={v=>search(v.target.value)}/></label><p>{pending.length} 筆待處理。待覆核由會計處理，退回或待付款由出納處理。</p>{pay&&menu(daily)}</article>
 {rows.slice().reverse().filter(z=>[z.type,z.note,display(z.category),z.status,z.via,z.ref,z.serial].join(' ').includes(q)).map(z=>{
 const pending=z.status==='待覆核',act=(op:string)=>run(op,{id:z.id})
 return <article key={z.id}><small>{z.date}　{z.status}</small><h2>{z.note}　{fmt(z.amount)} 元</h2><p>{z.type}／{display(z.category)}　{z.items||['同工代墊','預支核銷'].includes(z.type)?'':z.via}　{z.reason}</p>{z.items?.map(([k,n],i)=><p key={i}>{title(k)}　{n>0?'借':'貸'} {fmt(Math.abs(n))}</p>)}
 <p>系統單號　{z.serial||z.id}　／　原始憑證　{z.ref||'無單號'}　{z.party}{z.counters?'　清點人 '+z.counters:''}</p>
 <p>{z.occurred&&'發生日 '+z.occurred+'　'}{z.paid&&'實付日 '+z.paid+'　'}{z.settled&&'核銷日 '+z.settled}</p>
 {z.corrections?.map((v,i)=><p key={i}>科目調整　{v}</p>)}
 {z.picture&&<details><summary>查看憑證</summary><img loading="lazy" src={z.picture} alt="原始憑證"/></details>}
 {pending&&(z.maker===d?.actor||z.makers?.includes(d?.actor||''))&&<p>本人登錄，請交另一人覆核。</p>}
 {!locked&&<div className={s.row}>{pay&&(pending||z.status==='退回')&&<>{button('修改',()=>{form({...z});attach(false);go(daily)})}{reasonBox('remove',z.id,'刪除（填原因）','例如重複登錄',text=>void run('remove',{id:z.id,reason:text}))}</>}
 {pending&&audit&&z.maker!==d?.actor&&!z.makers?.includes(d?.actor||'')&&<><Approval key={z.id+'-'+z.category} e={z} busy={busy} send={v=>run('approve',v)}/>{reasonBox('reject',z.id,'退回（填原因）','例如請補發票',text=>void run('reject',{id:z.id,reason:text}))}</>}
 {z.status==='待付款'&&pay&&button('確認付款',()=>act('pay'),true)}
 {admin&&['已入帳','待付款'].includes(z.status)&&reasonBox('void',z.id,'撤銷核准（填原因）','撤銷後退出報表，例如金額誤植',text=>void run('void',{id:z.id,reason:text}))}</div>}</article>})}</>}

 {tab===reports&&<><article className="no-print"><h2>本月報表</h2>{stats}{target?.op==='count'&&<><label>模擬核對金額<input type='number' value={count} onChange={ev=>enter(ev.target.value)}/></label>{button(target.button,()=>run('count',{amount:Number(count)}))}</>}{button('列印報表',()=>window.print())}<p>報表以新台幣整元計，請款於確認付款後列為支出。未付款請款僅供追蹤。</p></article>
 <Sheet org={book.org||'台南市南科美善福音協會'} title="奉獻明細" period={'中華民國'+(Number(m.slice(0,4))-1911)+'年'+Number(m.slice(5,7))+'月'}><Table grid money="acct" fontPt={11} cols={['奉獻日期','分類','摘要','帳戶','清點人','金額']} rows={[...rows.filter(z=>z.type==='奉獻'&&z.status==='已入帳').map(z=>[z.date,display(z.category),z.note,z.via,z.counters||'—',z.amount]),['合計','','','','',rows.filter(z=>z.type==='奉獻'&&z.status==='已入帳').reduce((a,z)=>a+z.amount,0)]]}/></Sheet>
 <Reports r={r} org={book.org||'台南市南科美善福音協會'} period={'中華民國'+(Number(m.slice(0,4))-1911)+'年'+Number(m.slice(5,7))+'月'}/></>}
 {tab===bureau&&<><article className="no-print"><h2>社會局送件</h2><p>年度預算、決算四表、財產登記簿與送件包（公文函、會議紀錄、工作報告與計畫）都在這一頁。先選年度，依送件清單檢核逐項補齊，最後列印送件包簽章用印。</p></article><Annual book={book} run={run} canEdit={audit&&!lab}/></>}
 {tab===monthEnd&&<article><h2>月底對帳與結帳</h2><p>未附圖片 {rows.filter(z=>!z.picture).length} 筆，請逐筆確認原始憑證。異常現金、待辦與未結差異均會擋下鎖帳。</p>
 {audit&&!locked&&reasonBox('issue',undefined,'登記未達帳或差異','日期、金額、待查原因及經辦',text=>void run('issue',{reason:text}))}
 {book.issues?.filter(z=>z.m===m).map(z=><p key={z.id}>{z.why}　{z.resolution||'待查'}　{!z.resolution&&audit&&!locked&&reasonBox('resolve',z.id,'結案（填查核依據）','例如已核對存摺，差額為手續費',text=>void run('resolve',{id:z.id,reason:text}))}</p>)}
 {locked&&audit&&m===book.closed.at(-1)&&<p>{!book.reopen?reasonBox('askOpen',undefined,'申請反結帳（填原因）','例如漏登一筆奉獻，需更正',text=>void run('askOpen',{reason:text})):<>待核准　{book.reopen.why}　{admin&&book.reopen.by!==d?.actor&&button('主管核准反結帳',()=>run('reopen'))}</>}</p>}<p>先逐筆比對下方一般銀行與建堂專戶的日期、摘要及金額，再輸入月底的銀行結存與現金盤點。系統檢查餘額，逐筆核對由會計負責。</p>{stats}<p>① 收付未完成 {pending.length} 筆　② {checked?'已核對':'請依盤點表和銀行對帳單輸入金額'}　③ {locked?'已鎖定':'財務主管鎖帳'}</p>
 <Table cols={['銀行交易日期','科目','摘要','存入','支出']} rows={r.details.filter(t=>['1110','1111'].includes(t.account)).map(t=>[t.date,t.account,t.note,Math.max(t.amount,0),Math.max(-t.amount,0)])}/>
 {r.warnings.map((v,i)=><p className={s.notice} key={i}>{v}</p>)}
 {book.proof?.[m]&&<details><summary>已核對紀錄</summary>{book.proof[m].map((v,i)=><p key={i}>{v}</p>)}</details>}
 {audit&&!locked&&<>{amounts}<p>「銀行（元）」請填一般銀行，不要加上建堂專戶。現金差額 {cash===''?'—':fmt(Number(cash)-r.cash)}　銀行差額 {bank===''?'—':fmt(Number(bank)-r.bank)}</p><BankReview key={m+'-'+d?.rev} r={r} busy={busy} m={m} submit={v=>run('reconcile',{...values,...v})}/>　{admin&&checked&&button('鎖定本月',()=>{if(confirm('鎖定 '+m+' 及以前月份，不能再修改。確定？'))void run('close')},true)}</>}</article>}
 {tab===past&&(d?.history&&!demo?<Archive33/>:<article>此身分未開放歷史查詢。須使用另獲歷史查詢授權的會員帳號及解鎖檔。</article>)}
 {tab===backup&&<article><h2>異動紀錄</h2>{admin&&<><p>每次變更前保存快照。「每日 · 兩處已比對」表示當次每日副本已回讀比對。還原會取代目前帳本，並保留還原前副本。不能跨越鎖帳狀態。</p>{button('立即備份',()=>run('snapshot'))}　{button('加密異地備份並試還原',()=>run('mirror'))}{other&&<Compare a={other} b={book} m={m}/>}
 {d?.copies?.length?<p>最近備份：{new Date(d.copies[0].at).toLocaleString('zh-TW')}（{d.copies[0].kind}，版本 {d.copies[0].rev}）。每日自動備份並驗證。</p>:<p>尚無備份紀錄。</p>}<details><summary>查看帳本快照</summary>{d?.copies.map(t=><p key={t.id}>{t.kind}　{new Date(t.at).toLocaleString('zh-TW')}　版本 {t.rev}　{button('版本比較',()=>run('compare',{copy:t.id}))} {button('驗證還原',()=>run('verify',{copy:t.id}))} {button('還原 #'+t.id,()=>{if(confirm('還原到版本 '+t.rev+'？'))void run('restore',{copy:t.id})})}</p>)}</details></>}
 {d?.owner&&!demo&&<><h2>重置資料（網站管理員）</h2><p>練習結束、正式開始前使用。重置會清空目前帳本（單據、期初、對帳與鎖帳），回到空白帳本；重置前副本會保存，可還原。職務指派與歷史帳務不受影響。</p>{reasonBox('reset',undefined,'重置資料','輸入「重置資料」四個字確認',text=>{if(text!=='重置資料'){say('請輸入「重置資料」四個字確認。');return}if(confirm('確定清空目前帳本？重置前副本會保存。'))void run('reset',{confirm:text})})}</>}
 {book.events.map((v,i)=><p key={i}>{v}</p>)}</article>}

 </>}</main>
}
