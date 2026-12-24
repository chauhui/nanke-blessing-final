import Books from '@/components/Books'
import Head from 'next/head'
import {useEffect,useState,useRef} from 'react'
import NavBar from '@/components/NavBar'
import s from '@/styles/Finance292.module.css'
import {jobs,lessons,guides} from '@/lib/training292'
type Data={token?:string;stage:string;rev:number;role:string;log:{title:string;at:string;choice:string;role:string;amount:number}[];round:number;lesson:number;annual:number;qr:string;events:{at:string;duty:string;action:string}[];copies:{id:string;kind:string;at:string;remote:boolean;verified_at:string}[];msg:string;receipt:string;error:string}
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
 const res=await fetch('/api/finance-test/',{method:'POST',headers:{'Content-Type':'application/json','X-Lab':'292',Authorization:sessionStorage.getItem('demo292')||''},body:JSON.stringify({...args,op:action})})
 if(res.status===401||new URL(res.url).pathname.startsWith('/auth/')){throw Error('請重新登入')}
 return await res.json()
 }
 let a=await post(op)
 if(a.token)sessionStorage.setItem('demo292',a.token)
 if(a.stage!=='room')toggle(false)
 if(a.stage==='login')sessionStorage.removeItem('demo292')
 if(a.stage==='reload')a=await post('status')
 if(!alive.current)return
 if(a.error){if(op==='login')val('');say(a.error);if(op==='send'&&a.error.includes('新進度'))changed(true);return}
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
 const [ended,stop]=useState('')
 useEffect(()=>{
 const end=(ev:Event)=>stop((ev as CustomEvent).detail)
 window.addEventListener('demo-ended',end)
 return()=>window.removeEventListener('demo-ended',end)
 },[])
 const [legacy,toggle]=useState(false)
 useEffect(()=>{function back(e:Event){if(legacy&&mode!=='共同作帳'){e.preventDefault();tab('共同作帳');clear()}else if(legacy){e.preventDefault();toggle(false)}}window.addEventListener('books-back',back);return ()=>window.removeEventListener('books-back',back)},[mode,legacy])
 const ping=useRef(()=>{});ping.current=()=>{if(legacy&&d?.stage==='room'&&!document.hidden)void ask('ping')}
 useEffect(()=>{alive.current=true;void ask();const t=setInterval(()=>ping.current(),2000);return()=>{alive.current=false;clearInterval(t)}},[])
 const b=(text:string,fn:()=>void,main=false)=><button disabled={busy} className={main?s.primary:''} onClick={fn}>{text}</button>
 const stage=d?.stage,n=d?.log?.length||0,current=jobs[n],annual=mode==='全年練習',pos=(annual?d?.annual:d?.lesson)||0
 const totals=[5,6,7,8].map((k,i)=>jobs.slice(0,n).reduce((sum,t)=>sum+Number(t[k]),[2000,8000,0,0][i]))
 const input=<label>金額（元）<input type="number" min="0" value={answer} onChange={e=>val(e.target.value)}/></label>

 if(ended)return <><NavBar/><main className={s.page}><article role="alert"><h1>已在其他裝置登入</h1><p>{ended}</p><p>同一帳號一次只能在一台裝置使用，這台已自動登出，避免兩邊同時送出造成重複。未送出的內容不會同步；請在新裝置核對最後一筆後繼續。若要回到這台使用，重新登入即可，另一台會自動登出。</p><button onClick={()=>{sessionStorage.removeItem('demo292');location.reload()}}>返回登入頁</button></article></main></>
 if(stage==='room'&&!legacy)return <><NavBar/><Books demo training={()=>toggle(true)} exit={()=>ask('exit')}/></>
 return <><Head><title>財務練習室｜南科福氣教會</title><meta name="robots" content="noindex,nofollow"/></Head><NavBar/><div className={s.wrap}>
 <section><a href="/member">回會友專區</a><span>／　獨立測試區</span></section>
 <header><small>FINANCE　·　{legacy?"共同練習":"V3.6"}</small><h1>{legacy?'財務練習室':'財務管理'}{stage==='room'?'　／　'+d?.role:''}</h1></header>
 {msg&&<p role="status" className={s.message}>{msg}</p>}
 {!d?<article>{busy?'正在開啟測試帳…':b('重新連線',()=>ask())}</article>:stage!=='room'?<article><h2>測試帳號登入</h2><p>每位同工使用自己的帳號，有效兩小時。同一帳號在別處登入會讓這裡登出，換裝置前請確認已儲存。</p>
 <form onSubmit={e=>{e.preventDefault();void ask('login',{name:code,password:answer})}}>
 <label>帳號<input autoComplete="username" required value={code} onChange={e=>fill(e.target.value)}/></label>
 <label>密碼<input type="password" autoComplete="current-password" required value={answer} onChange={e=>val(e.target.value)}/></label>
 <button type="submit" className={s.primary} disabled={busy}>登入測試</button></form></article>:
 <><section>{b("回今日工作",()=>toggle(false),true)}{['共同作帳','新手 18 步','全年練習','同工指南',...(d.role==='主管'?['驗收與備份']:[])].map(x=><span key={x}>{b(x,()=>{tab(x);clear();say('')},mode===x)}</span>)}{b('更新',()=>ask())}{b('離開練習室',()=>ask('exit'))}</section>
 {mode==='共同作帳'?<div className={s.grid}><div><article><small>六月模擬　／　第 {d.round} 輪　·　已完成 {n} / {jobs.length} 步</small><progress max={jobs.length} value={n}/>
 {current?<><h2>{current[0]}　·　{current[1]}</h2><p className={s.step}>{current[2]}</p>
 {n>=6&&b('查看 C04 模擬發票',()=>ask('receipt'))}{receipt&&<p className={s.badge}>{receipt}</p>}
 {d.role===current[0]?<><label>怎麼處理？<select value={choice} onChange={e=>pick(e.target.value)}><option value="">請選擇</option>{choices.map(v=><option key={v}>{v}</option>)}</select></label>{input}
 {n===5&&<label><input type="checkbox" checked={attach} onChange={e=>mark(e.target.checked)}/>附上模擬發票 C04</label>}
 {stale?b('更新後再試',()=>ask(),true):b('確認送出',()=>answer!==''&&choice?ask('send',{amount:Number(answer),choice,rev:d.rev,attach}):say('請選處理方式並填金額。'),true)}</>:<p className={s.badge}>請等{current[0]}接手。頁面每 5 秒檢查進度，等待時可先做個人練習。</p>}</>:<><h2>本輪模擬月結已鎖定</h2><p>請主管檢查紀錄及備份，再開始下一輪。</p>{d.role==='主管'&&b('保留快照並開新一輪',()=>{if(confirm('封存本輪並重新練習？'))void ask('restart',{rev:d.rev})})}</>}
 </article><article><h2>交接紀錄</h2>{!n&&'請出納先開始。'}{d.log.slice().reverse().map((t,i)=><details key={i}><summary>{t.role}　{t.title}　{fmt(t.amount)} 元</summary>{when(t.at)}　{t.choice}</details>)}</article></div>
 <aside><article><small>本輪餘額　／　版本 {d.rev}</small><h2>錢在哪裡？</h2>{['零用金','一般銀行','本月收入','本月支出'].map((x,i)=><p key={x}>{x}　{fmt(totals[i])} 元</p>)}<p className={s.badge}>本月餘絀　{fmt(totals[2]-totals[3])} 元</p></article><article><h2>交接方式</h2>用各自的帳號登入同一個練習室。每筆送出後看交接紀錄。若中斷，請先更新確認是否已送達。</article></aside></div>:
 mode==='同工指南'?<>{guides.map(g=><article key={g[0]}><h2>{g[0]}</h2>{g.slice(1).map((v,i)=><p key={i}>{i+1}　{v}</p>)}</article>)}</>:
 mode==='驗收與備份'?<><article><h2>共用帳快照</h2>送出後自動保存，測試區不排程每日備份。還原檢查會在獨立區讀回練習資料與課程進度，不覆寫現況。<p>{b('立即備份到兩處',()=>ask('backup'),true)}</p>
 {d.copies.map(t=><details key={t.id}><summary>{when(t.at)}　{t.kind}　{t.remote?'兩處已存':'資料庫快照'}</summary>{t.verified_at?'上次核對 '+when(t.verified_at):'尚未試還原'}　{b('驗證還原',()=>ask('restore',{id:t.id}))}</details>)}</article>
 <article><h2>操作與驗收紀錄</h2>{d.events.map((z,i)=><p key={i}>{when(z.at)}　{z.duty}　{z.action}</p>)}</article></>:
 <article><small>個人練習　·　已完成 {pos} / {annual?12:18}</small>{pos>=(annual?12:18)?<h2>已完成本課程</h2>:<><h2>{annual?'第 '+(pos+1)+' 月':'第 '+(pos+1)+' 步'}</h2><p>{annual?'月初有 '+fmt(10000+1500*pos)+' 元，收到 2,500 元，支出 1,000 元。月底還剩多少？':lessons[pos][0]}</p>{input}{b('送出答案',()=>answer!==''?ask('learn',{pos,amount:Number(answer),track:annual?'annual':'lesson'}):say('請先填金額'),true)}</>}</article>}</>}</div></>
}
