import Head from 'next/head'
import {useEffect,useState,useRef} from 'react'
import NavBar from '@/components/NavBar'
import s from '@/styles/Finance292.module.css'
import {jobs,lessons,guides} from '@/lib/training292'
type Data={stage:string;rev:number;role:string;log:{title:string;at:string;choice:string;role:string;amount:number}[];round:number;lesson:number;annual:number;qr:string;events:{at:string;duty:string;action:string}[];copies:{id:string;kind:string;at:string;remote:boolean;verified_at:string}[];msg:string;receipt:string;error:string}
const fmt=(v:number)=>v.toLocaleString('zh-TW')
const when=(v:string)=>new Date(v).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})
const choices=Array.from(new Set(jobs.map(t=>t[3]))).sort()
export default function Finance(){
 const [d,set]=useState<Data|null>(null),[msg,say]=useState(''),[mode,tab]=useState('共同作帳'),[busy,wait]=useState(false),[answer,val]=useState(''),[code,fill]=useState(''),[choice,pick]=useState(''),[attach,mark]=useState(false),[receipt,show]=useState(''),[stale,changed]=useState(false)
 const lock=useRef(false),alive=useRef(true)
 const clear=()=>{val('');pick('');mark(false);show('');fill('');changed(false)}
 const ask=async(op='status',args:Record<string,unknown>={})=>{
 if(lock.current&&op==='ping')return
 if(lock.current) {say('更新中，請稍後再按一次。');return}
 lock.current=true
 if(op!=='ping'){wait(true);say('')}
 try{
 const post=async(action:string):Promise<Data>=>{
 const res=await fetch('/api/member/finance/',{method:'POST',headers:{'Content-Type':'application/json','X-Lab':'292'},body:JSON.stringify({...args,op:action})})
 if(res.status===401||new URL(res.url).pathname.startsWith('/auth/')){location.href='/auth/login?callbackUrl=/member/finance';throw Error('請重新登入')}
 return await res.json()
 }
 let a=await post(op)
 if(a.stage==='reload')a=await post('status')
 if(!alive.current)return
 if(a.error){say(a.error);if(op==='send'&&a.error.includes('新進度'))changed(true);return}
 if(op==='receipt'){show(a.receipt);return}
 if(op==='ping'&&!a.stage){
 if(a.rev===d?.rev)return
 if(answer||choice||attach){changed(true);say('同工已更新。請按更新檢查最新內容，避免重複送出。');return}
 a=await post('status');if(a.error){say(a.error);return}
 }
 clear();set(a);say(a.msg||(op==='ping'?'已接收同工更新。':''))
 if(a.stage!=='room')tab('共同作帳')
 }catch{say('網路中斷或服務無法使用。請更新檢查紀錄，不要重複送出。');if(op==='send')changed(true)}
 finally{lock.current=false;wait(false)}
 }
 useEffect(()=>{function back(e:Event){if(mode!=='共同作帳'){e.preventDefault();tab('共同作帳');clear()}}window.addEventListener('books-back',back);return ()=>window.removeEventListener('books-back',back)},[mode])
 const ping=useRef(()=>{});ping.current=()=>{if(d?.stage==='room'&&!document.hidden)void ask('ping')}
 useEffect(()=>{alive.current=true;void ask();const t=setInterval(()=>ping.current(),5000);return()=>{alive.current=false;clearInterval(t)}},[])
 const b=(text:string,fn:()=>void,main=false)=><button disabled={busy} className={main?s.primary:''} onClick={fn}>{text}</button>
 const stage=d?.stage,n=d?.log?.length||0,current=jobs[n],annual=mode==='全年練習',pos=(annual?d?.annual:d?.lesson)||0
 const totals=[5,6,7,8].map((k,i)=>jobs.slice(0,n).reduce((sum,t)=>sum+Number(t[k]),[2000,8000,0,0][i]))
 const input=<label>金額（元）<input type="number" min="0" value={answer} onChange={e=>val(e.target.value)}/></label>
 const auth=stage==='invite'
 return <><Head><title>財務練習室｜南科福氣教會</title><meta name="robots" content="noindex,nofollow"/></Head><NavBar/><div className={s.wrap}>
 <section><a href="/member">← 會員專區</a><span>／　同工培訓</span></section>
 <header><small>FINANCE PRACTICE　·　V2.9.2</small><h1>財務練習室{stage==='room'?'　／　'+d?.role:''}</h1>全程使用虛擬資料。這裡不會讀寫正式帳，請勿輸入真實帳務或個資。</header>
 {msg&&<p role="status" className={s.message}>{msg}</p>}
 {!d?<article>{busy?'正在確認會員資格…':b('重新連線',()=>ask())}</article>:stage!=='room'?<article><small>限定受邀同工</small><h2>{auth?'領取你的練習職務':d.role+'・動態驗證'}</h2>
 {auth?<p>請用自己的已核准會員帳號，輸入負責人交給你的一次性邀請碼。綁定後不能與其他人交換職務。</p>:stage==='activate'?<><p>確認職務正確後，請在 10 分鐘內用驗證器 App 掃描，再輸入六位數。請保留驗證器設定，不要分享圖片。</p><img src={d.qr} width="216" height="216" alt="個人驗證器綁定碼"/></>:<p>請從個人驗證器輸入六位數。每次驗證可使用 30 分鐘，離開共用電腦前請同時登出會員。</p>}
 <label>{auth?'邀請碼':'驗證碼'}<input value={code} autoComplete="off" type={auth?'password':'text'} inputMode={auth?'text':'numeric'} onChange={e=>fill(e.target.value)}/></label>
 {b(auth?'核對邀請碼':'確認並進入',()=>ask(auth?'enroll':stage==='activate'?'activate':'verify',auth?{code}:{token:code.trim()}),true)}</article>:
 <><section>{['共同作帳','新手 18 步','全年練習','同工指南',...(d.role==='主管'?['驗收與備份']:[])].map(x=><span key={x}>{b(x,()=>{tab(x);clear();say('')},mode===x)}</span>)}{b('更新',()=>ask())}{b('離開練習室',()=>ask('exit'))}</section>
 {mode==='共同作帳'?<div className={s.grid}><div><article><small>六月模擬　／　第 {d.round} 輪　·　已完成 {n} / {jobs.length} 步</small><progress max={jobs.length} value={n}/>
 {current?<><h2>{current[0]}　·　{current[1]}</h2><p className={s.step}>{current[2]}</p>
 {n>=6&&b('查看 C04 模擬發票',()=>ask('receipt'))}{receipt&&<p className={s.badge}>{receipt}</p>}
 {d.role===current[0]?<><label>怎麼處理？<select value={choice} onChange={e=>pick(e.target.value)}><option value="">請選擇</option>{choices.map(v=><option key={v}>{v}</option>)}</select></label>{input}
 {n===5&&<label><input type="checkbox" checked={attach} onChange={e=>mark(e.target.checked)}/>附上模擬發票 C04</label>}
 {stale?b('更新後再試',()=>ask(),true):b('確認送出',()=>answer!==''&&choice?ask('send',{amount:Number(answer),choice,rev:d.rev,attach}):say('請選處理方式並填金額。'),true)}</>:<p className={s.badge}>請等{current[0]}接手。頁面每 5 秒檢查進度，等待時可先做個人練習。</p>}</>:<><h2>本輪模擬月結已鎖定</h2><p>請主管檢查紀錄及備份，再開始下一輪。</p>{d.role==='主管'&&b('保留快照並開新一輪',()=>{if(confirm('封存本輪並重新練習？'))void ask('restart',{rev:d.rev})})}</>}
 </article><article><h2>交接紀錄</h2>{!n&&'請出納先開始。'}{d.log.slice().reverse().map((t,i)=><details key={i}><summary>{t.role}　{t.title}　{fmt(t.amount)} 元</summary>{when(t.at)}　{t.choice}</details>)}</article></div>
 <aside><article><small>本輪餘額　／　版本 {d.rev}</small><h2>錢在哪裡？</h2>{['零用金','一般銀行','本月收入','本月支出'].map((x,i)=><p key={x}>{x}　{fmt(totals[i])} 元</p>)}<p className={s.badge}>本月餘絀　{fmt(totals[2]-totals[3])} 元</p></article><article><h2>交接方式</h2>用各自的帳號登入同一個練習室。每筆送出後看交接紀錄。若中斷，請先更新確認是否已送達。</article></aside></div>:
 mode==='同工指南'?<>{guides.map(g=><article key={g[0]}><h2>{g[0]}</h2>{g.slice(1).map((v,i)=><p key={i}>{i+1}　{v}</p>)}</article>)}<article>完整舊版教學、值班指南與歷史資料保留在教會本機版。雲端只使用虛擬資料。</article></>:
 mode==='驗收與備份'?<><article><h2>共用帳快照</h2>送出後自動保存，另排程每日備份。還原檢查會在獨立區讀回練習資料與課程進度，不覆寫現況。<p>{b('立即備份到兩處',()=>ask('backup'),true)}</p>
 {d.copies.map(t=><details key={t.id}><summary>{when(t.at)}　{t.kind}　{t.remote?'兩處已存':'資料庫快照'}</summary>{t.verified_at?'上次核對 '+when(t.verified_at):'尚未試還原'}　{b('驗證還原',()=>ask('restore',{id:t.id}))}</details>)}</article>
 <article><h2>操作與驗收紀錄</h2>{d.events.map((z,i)=><p key={i}>{when(z.at)}　{z.duty}　{z.action}</p>)}</article></>:
 <article><small>個人練習　·　已完成 {pos} / {annual?12:18}</small>{pos>=(annual?12:18)?<h2>已完成本課程</h2>:<><h2>{annual?'第 '+(pos+1)+' 月':'第 '+(pos+1)+' 步'}</h2><p>{annual?'月初有 '+fmt(10000+1500*pos)+' 元，收到 2,500 元，支出 1,000 元。月底還剩多少？':lessons[pos][0]}</p>{input}{b('送出答案',()=>answer!==''?ask('learn',{pos,amount:Number(answer),track:annual?'annual':'lesson'}):say('請先填金額'),true)}</>}</article>}</>}</div></>
}
