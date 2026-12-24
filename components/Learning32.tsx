import {useEffect,useState} from 'react'
import {guides,lessons} from '@/lib/training292'
import {call} from './BookTools'
import s from '@/styles/Books.module.css'

const routes:Record<string,string[][]>={
 出納:[
 ['清點奉獻','兩人一起清點。選「奉獻」及「現金」，填 3,600 元、日期和摘要「清點 A01」，按「送出覆核」。','日常作帳'],
 ['查覆核結果','查看 A01 是否已入帳。退回時讀原因，修改原單後再送，不要另開一張。','收付與覆核'],
 ['現金存銀行','A01 入帳後，選「轉帳」從現金轉出 3,000 元，寫上存款單號。這筆不再算收入。','日常作帳'],
 ['請款與付款','先送請款，附模擬發票。會計核准後才實際付款，回原單確認付款一次。','收付與覆核'],
 ['月底交接','從零開始且只做 A01 和轉帳時，現金剩 600 元，銀行有 3,000 元。實點有差異先告知會計。','帳務與報表']],
 會計:[
 ['核對清點單','從待覆核找到 A01，核對日期、支付方式和 3,600 元。相符才核准，缺件時寫明原因並退回。','收付與覆核'],
 ['檢查付款','逐張看單號、用途及附件，確認沒有重複請款。核准後交出納付款，請勿代替出納確認。','收付與覆核'],
 ['核銷與追蹤','看預支、代墊及借款的未結餘額，向經手人索取單據或退款證明。','往來追蹤'],
 ['核對銀行','核對逐筆明細和實點金額。一般銀行與建堂專戶分開，差異要登記並查明原因。','對帳與月結'],
 ['交主管鎖帳','核對收入、支出及餘絀。完成對帳後請另一位財務主管鎖帳。重開時由會計先填申請原因。','帳務與報表']],
 管理員:[
 ['先核對期初','第一筆送出前確認月份與期初現金、銀行金額。若已有資料，不要重設期初。','我的工作台'],
 ['檢查分工','確認出納已送審、會計已覆核，退件及待付款已處理。不能核准自己經手的單據。','收付與覆核'],
 ['審閱報表','核對收入減支出是否等於本月餘絀，再核對實點表和存摺。未明差額先交回查明。','帳務與報表'],
 ['確認備份','選「加密異地備份並試還原」，展開快照按「驗證還原」。單純驗證時不要按會覆蓋試用帳的還原按鈕。','備份與紀錄'],
 ['鎖定及重開','由會計完成對帳後，確認月份再按「鎖定本月」。如須更正，會計申請、主管核准，再重新對帳鎖定。','對帳與月結']]
}
const checks:Record<string,[string,number,string]>={
 出納:['收到 3,600 元，其中 3,000 元存銀行，手上還有多少現金？',600,'3,600 − 3,000'],
 會計:['申請 480 元，發票只有 400 元。應退回查明多少差額？',80,'480 − 400'],
 管理員:['本月收入 3,600 元、支出 480 元，鎖帳前應核對的餘絀是多少？',3120,'3,600 − 480']
}
const tracks=['職務小測驗','新手 18 步','全年練習']
export default function Learning({role,demo,go,training}:{role:string,demo:boolean,go:(t:string)=>void,training?:()=>void}){
 const chief=role==='管理員',name=chief?'財務主管':role
 const guide=guides.find(v=>v[0]===(chief?'主管':role))!
 const [track,choose]=useState(0),[pos,set]=useState<number|null>(null),[val,fill]=useState(''),[msg,say]=useState(''),[busy,wait]=useState(false)
 const count=[1,18,12][track]
 const i=pos??0,start=10000+i*1500
 const [question,answer,hint]=track===0?checks[role]:track===1?[lessons[i]?.[0],lessons[i]?.[1],'請重讀題目，注意轉帳、待付款和重複單據。']:['月初 '+start+' 元，收入 2,500 元，支出 1,000 元。月底剩多少？',start+1500,'期初加收入，再減支出。']
 useEffect(()=>{
 let active=true
 set(null);say('');fill('')
 call(demo,{op:'study',role,track}).then(r=>{if(active){if(r.error)say(r.error);else set(r.pos)}}).catch(()=>{if(active)say('讀取進度失敗，請重新整理。')})
 return()=>{active=false}
 },[demo,role,track])
 async function submit(reset=false){
 if(!reset&&(!val.trim()||Number(val)!==answer)){say('再試一次。'+hint);return}
 wait(true)
 try{
 const r=await call(demo,{op:'study',role,track,pos,next:reset?0:i+1})
 if(r.error){say(r.error);return}
 set(r.pos);fill('');say(reset?'已重新開始。':'答對了，進度已儲存。')
 }catch{say('未確認儲存，請重新載入進度。')}finally{wait(false)}
 }
 return <>
 <article><small>{name}專屬學習</small><h2>{name}操作教學</h2>
 <p>先按順序看步驟，再到下方練習。答題只記個人進度。按「前往」會進入共用試用帳，請使用模擬資料。</p>
 {routes[role].map(([title,body,to],idx)=><details key={title} open={idx===0}><summary>{idx+1}　{title}</summary><p>{body}</p><button onClick={()=>go(to)}>前往{to}</button></details>)}
 <h2>{name}同工指南</h2>{guide.slice(1).map((v,k)=><p key={k}>{k+1}．{v}</p>)}</article>
 <article><h2>自己練習</h2><div className={s.row}>{tracks.map((t,k)=><button key={t} disabled={busy} aria-pressed={track===k} className={track===k?s.active:''} onClick={()=>{if(k!==track){set(null);choose(k)}}}>{t}</button>)}</div>
 <p>進度依帳號及職務分開儲存。舊版進度留在原練習室。</p>
 {pos===null?<p>正在讀取進度…</p>:i>=count?<><strong>已完成 {count} / {count}</strong>　<button disabled={busy} onClick={()=>{if(confirm('重新開始本項練習？'))void submit(true)}}>重新練習</button></>:<>
 <small>第 {i+1} / {count} {track===2?'月':'題'}</small><p>{question}</p>
 <div className={s.row}><label>答案（元）<input inputMode="numeric" type="number" min="0" value={val} onChange={e=>fill(e.target.value)}/></label><button className={s.active} disabled={busy} onClick={()=>submit()}>送出答案</button></div></>}
 <p role="status">{msg}</p></article>
 <details><summary>接續舊版共同練習</summary><p>只有接續原來的多人練習才需要舊版入口。上面的課程可以直接學習。</p>
 {training?<button onClick={training}>回到舊版練習室</button>:<a href="/member/finance/">接續已綁定的練習室</a>}</details>
 </>
}
