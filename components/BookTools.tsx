import {RoleChecks,type Grant} from './FinanceRoles'
import {useState} from 'react'
import {roles} from '@/lib/books'
import s from '@/styles/Books.module.css'
export async function call(demo:boolean,body:object){
 const res=await fetch('/api/books/',{method:'POST',headers:{'Content-Type':'application/json','X-Books':'3',...(demo?{'X-Demo':'1',Authorization:sessionStorage.getItem('demo292')||''}:{})},body:JSON.stringify(body)})
 return res.json()
}
export function Table({cols,rows}:{cols:string[],rows:(string|number)[][]}){
 const csv=()=>{
 const quote=(x:string|number)=>'"'+String(x).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"'
 const url=URL.createObjectURL(new Blob(['\ufeff'+[cols,...rows].map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='試用帳-'+cols[0]+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
 return <><div className={s.scroll}><table><thead><tr>{cols.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{typeof v==='number'?v.toLocaleString('zh-TW'):v}</td>)}</tr>)}</tbody></table></div><p>{rows.length} 筆　<button onClick={csv}>下載 CSV</button></p></>
}
type User=Grant & {name:string,email:string,id:string,duty:string,history:boolean}
export function Staff({back}:{back:()=>void}){
 const [users,set]=useState<User[]>([]),[me,self]=useState(''),[q,search]=useState(''),[msg,say]=useState(''),[busy,lock]=useState(false)
 async function run(x:object){
 lock(true)
 try{const a=await call(false,x);if(a.error){set([]);say(a.error);return}
 set(a.users);self(a.uid);say('target' in x?'已更新財務職務。請返回工作台。':'請核對姓名和信箱，再指定職務。')}
 catch{say('無法連線，請重新查詢。')}finally{lock(false)}
 }
 return <article><h2>財務職務管理</h2><p>僅影響試用帳。財務主管可以獨立作帳、覆核、還原及鎖帳，無法因此取得網站管理權。</p>
 <div className={s.row}><button onClick={back}>返回工作台</button><button disabled={busy} onClick={()=>run({op:'staff'})}>查詢已核准會員</button><input placeholder="姓名或信箱" value={q} onChange={e=>search(e.target.value)}/></div><p role="status">{msg}</p>
 {users.filter(u=>(u.name+u.email).toLowerCase().includes(q.toLowerCase())).slice(0,50).map(u=><section key={u.id+JSON.stringify(u.duties)+u.history}><hr/><p>{u.id===me?'我的帳號 · ':''}{u.name}　{u.email}</p><RoleChecks user={u} name={u.name+' '+u.email} done={v=>{set(users.map(z=>z.id===v.id?{...z,...v}:z));say('已更新財務職務。請返回工作台。')}}/></section>)}</article>
}
type Voucher={date:string,id:string,note?:string,lines:[string,number][]}
export function History(){
 const [data,set]=useState<Record<string,Voucher[]>>({}),[part,choose]=useState('115 上半年'),[q,search]=useState(''),[msg,say]=useState('')
 const [box,chooseBox]=useState<File>()
 async function unlock(f:File){
 try{
 const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob((await f.text()).trim()),v=>v.charCodeAt(0)),'AES-GCM',false,['decrypt'])
 if(!box){say('請先選加密副本。');return}
 const bytes=new Uint8Array(await box.arrayBuffer())
 const text=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))
 const groups=JSON.parse(new TextDecoder().decode(text))
 set(groups);say('已解鎖本機唯讀副本。離開本頁即清除。')
 }catch{set({});say('無法解鎖，請確認權限及本機解鎖檔。')}
 }
 async function read(f:File){
 try{
 const text=await f.text()
 const extract=(k:string,end:string)=>{const line=text.split('const '+k+'=')[1].split('\n')[0];return JSON.parse(line.slice(0,line.lastIndexOf(end)+1))}
 const a=extract('archive26','}'),h=extract('hist',']')
 const groups:Record<string,Voucher[]>={'113 期末餘額':[{date:'2024-12-31',id:'餘額',lines:Object.entries(a.prior)}],'114 日記帳':a.normal,'114 總分類帳':[...a.normal,a.extra],'114 年末結轉':a.close,'115 上半年':h}
 for(const rows of Object.values(groups))for(const r of rows)if(typeof r.date!=='string'||typeof r.id!=='string'||!Array.isArray(r.lines)||r.lines.some(([k,n])=>typeof k!=='string'||!Number.isFinite(n)))throw Error()
 set(groups);say('已唯讀載入。離開本頁即清除。')
 }catch{set({});say('無法讀取，請選擇原本的 NKBBC-V2.8.html。')}
 }
 return <article><h2>歷史帳務 · 唯讀</h2><p>使用本機加密副本時，先選取 .bin，再選取 .key。檔案只在本機使用，請勿轉傳。</p><label>本機加密副本<input type="file" accept=".bin" onChange={e=>{chooseBox(e.target.files?.[0]);set({})}}/></label><label>本機解鎖檔<input type="file" accept=".key" onChange={e=>{const f=e.target.files?.[0];if(f)void unlock(f)}}/></label><p>或從下載資料夾 NKBBC-V2.9.1 選取 NKBBC-V2.8.html。只在目前瀏覽器讀取資料，不執行檔案或上傳。113 年只有期末餘額。</p>
 <input aria-label="讀取本機舊檔" type="file" accept=".html" onChange={e=>{const f=e.target.files?.[0];if(f)void read(f)}}/><p>{msg}</p>
 {data[part]&&<><select value={part} onChange={e=>choose(e.target.value)}>{Object.keys(data).map(k=><option key={k}>{k}</option>)}</select><input placeholder="日期、科目或傳票" value={q} onChange={e=>search(e.target.value)}/>
 <p>同科目借減貸合計，114 年含調整、不含結轉。115 年只含上半年。請輸入完整科目代碼。</p>
 {q&&Object.entries(data).filter(([k])=>!k.includes('日記')&&!k.includes('結轉')).map(([k,rows])=><span key={k}>{k}　{rows.flatMap(r=>r.lines).reduce((v,[c,n])=>v+(c===q?n:0),0).toLocaleString()}　</span>)}
 <div className={s.scroll}><table><thead><tr><th>日期</th><th>傳票</th><th>科目</th><th>借</th><th>貸</th></tr></thead><tbody>{data[part].flatMap(r=>r.lines.map(([k,n])=>[r.date,r.id,k,Math.max(n,0),Math.max(-n,0)])).filter(r=>r.join(' ').includes(q)).map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div></>}
 </article>
}
