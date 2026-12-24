import {useEffect,useRef,useState} from 'react'
import {call} from './BookTools'
import s from '@/styles/Books.module.css'
type Doc={id:number,year:string,name:string,sha:string,rows:[string,string][]}
type Index={data:Doc[],groups:Record<string,{date:string,id:string,lines:[string,number][]}[]>}
const raw=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
async function read(id:number,key:CryptoKey){
 const parts:Uint8Array[]=[]
 let n=1
 for(let part=0;part<n;part++){
 const r=await call(false,{op:'archive',id,part})
 if(!r.data||r.pieces>50)throw Error()
 parts.push(raw(r.data));n=r.pieces
 }
 const buf=new Uint8Array(parts.reduce((sum,x)=>sum+x.length,0))
 let p=0
 for(const part of parts){buf.set(part,p);p+=part.length}
 return crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12),additionalData:new TextEncoder().encode('vault33:'+id)},key,buf.slice(12))
}
export default function Archive33(){
 const [index,set]=useState<Index>(),key=useRef<CryptoKey|null>(null),active=useRef(0)
 const [msg,say]=useState(''),[year,y]=useState(''),[month,m]=useState(''),[word,q]=useState(''),[amount,a]=useState(''),[doc,d]=useState(0),[page,go]=useState(0)
 function clear(){active.current++;key.current=null;set(undefined);say('');q('');a('');d(0);go(0)}
 useEffect(()=>{const hide=()=>{if(document.hidden)clear()};document.addEventListener('visibilitychange',hide);return()=>{active.current++;key.current=null;document.removeEventListener('visibilitychange',hide)}},[])
 async function unlock(file:File){
 const token=++active.current
 say('正在驗證權限與封存索引…')
 try{
 const k=await crypto.subtle.importKey('raw',raw((await file.text()).trim()),'AES-GCM',false,['decrypt'])
 const result=JSON.parse(new TextDecoder().decode(await read(0,k)))
 if(token===active.current){key.current=k;set(result);say('')}
 }catch{if(token===active.current)say('無法解鎖。請確認查閱授權、解鎖檔與連線。')}
 }
 async function original(f:Doc){
 const token=active.current
 try{
 if(!key.current)return
 say('正在核對原件…')
 const buf=await read(f.id,key.current)
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),v=>v.toString(16).padStart(2,'0')).join('')
 if(token!==active.current)return
 if(hash!==f.sha)throw Error()
 const url=URL.createObjectURL(new Blob([buf],{type:'application/octet-stream'}))
 const link=document.createElement('a');link.href=url;link.download=f.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
 say('原件雜湊相符。下載的副本含敏感資訊，請妥善保管。')
 }catch{say('無法核實原件，已停止下載。')}
 }
 if(!index)return <article><h2>雲端歷史帳務 · 唯讀</h2><p>請選取保管人提供的「歷史帳唯讀解鎖.key」。解鎖檔只在這台電腦使用，不會上傳。切換分頁或離開時會鎖回。</p><label>選取解鎖檔<input type="file" accept=".key" onChange={e=>{const f=e.target.files?.[0];if(f)void unlock(f);e.target.value=''}}/></label><p role="status">{msg}</p></article>
 const files=index.data.filter(f=>!year||year===f.year),selected=files.find(f=>f.id===doc)
 const years=['113','114','115']
 const match=(v:string)=>word.trim().split(/\s+/).every(k=>v.toLowerCase().includes(k.toLowerCase()))&&(!amount||v.replace(/,/g,'').split(/[^0-9]+/).includes(amount.replace(/,/g,'')))&&(!month||new RegExp('(?:11[345]|202[456])[-/]0?'+Number(month)+'[-/]').test(v))
 const rows=files.filter(f=>!doc||doc===f.id).flatMap(f=>f.rows.filter(r=>match(r[1])).map(r=>[f.name,...r]))
 const records=Object.entries(index.groups).filter(([k])=>!year||k.startsWith(year)).flatMap(([k,entries])=>entries.flatMap(t=>t.lines.map(([code,n])=>[k,t.date+' '+t.id,code+'　'+n])).filter(r=>match(r.join(' '))))
 const all=doc?rows:[...rows,...records]
 return <article><div className={s.row}><h2>歷史帳務 · 唯讀</h2><button onClick={clear}>立即鎖回</button></div>
 <p>共 {index.data.length} 份原檔。115 年六月與九月暫結版分開保存：九月版回溯調整五月其他費用 +24,000 元、六月 +8,000 元，交通費 B 併入 A，待事務所確認定稿。113 年申報書為掃描件，請查閱原件。</p>
 <div className={s.grid}><label>年度<select value={year} onChange={e=>{y(e.target.value);d(0);go(0)}}><option value="">全部年度</option>{years.map(v=><option key={v}>{v}</option>)}</select></label>
 <label>月份（有日期的列）<select value={month} onChange={e=>{m(e.target.value);go(0)}}><option value="">全年</option>{Array.from({length:12},(_,j)=><option key={j}>{j+1}</option>)}</select></label>
 <label>科目、摘要或傳票號<input value={word} onChange={e=>{q(e.target.value);go(0)}}/></label><label>金額（元）<input value={amount} inputMode="numeric" onChange={e=>{a(e.target.value);go(0)}}/></label></div>
 <label>原始文件<select style={{minWidth:0}} value={doc} onChange={e=>{d(+e.target.value);go(0)}}><option value={0}>全部文件與分錄</option>{files.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
 {selected&&<button onClick={()=>original(selected)}>下載已核驗原件</button>}<p role="status">{msg}</p>
 <details><summary>跨年度比較（依目前科目與月份）</summary><p>113 年為期末餘額，114 年為全年日記帳，115 年只到六月。下表為各科目借方減貸方，不可直接當年度餘絀。</p>
 {years.map(v=>{const pairs=Object.entries(index.groups).filter(([k])=>k.startsWith(v)&&(v!=='114'||k.includes('日記'))).flatMap(([,rs])=>rs.flatMap(t=>t.lines.filter(([k,n])=>match(t.date+' '+t.id+' '+k+' '+n))))
 const totals=new Map<string,number>();for(const [code,n] of pairs)totals.set(code,(totals.get(code)||0)+n)
 return <p key={v}><b>{v} 年　</b>{[...totals].map(([k,n])=>k+'　'+n.toLocaleString()).join(' ／ ')||'無符合的分錄'}</p>})}</details>
 <p>{all.length} 列，含不同版本與分錄索引，請勿重複加總。</p>
 <div className={s.row}><button disabled={!page} onClick={()=>go(page-1)}>上頁</button>第 {page+1} 頁<button disabled={(page+1)*40>=all.length} onClick={()=>go(page+1)}>下頁</button></div>
 {all.slice(page*40,page*40+40).map(([name,at,line],j)=><div style={{padding:10,borderBottom:'1px solid #ddd'}} key={j}><small>{name}　{at}</small><p>{line}</p></div>)}</article>
}