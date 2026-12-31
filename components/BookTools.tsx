import {useState,createContext,useContext} from 'react'
import {roles} from '@/lib/books'
import s from '@/styles/Books.module.css'
export async function call(demo:boolean,body:object,signal?:AbortSignal){
 const res=await fetch('/api/books/',{signal,method:'POST',headers:{'Content-Type':'application/json','X-Books':'3',...(demo?{'X-Demo':'1',Authorization:sessionStorage.getItem('demo292')||''}:{})},body:JSON.stringify(body)})
 const r=await res.json()
 if(demo&&r.expired)window.dispatchEvent(new CustomEvent('demo-ended',{detail:r.error}))
 if(res.status>=500)throw Error('連線未確認')
 return r
}
const SheetCtx=createContext<{org?:string,title:string,period?:string,sign?:boolean}|null>(null)
const kai='"標楷體","DFKai-SB","KaiTi","BiauKai",serif'
export function PrintStyle(){
 return <style>{`@page{size:A4 portrait;margin:10mm 10mm 12mm}
 @media print{body{background:#fff!important}nav,button,select,input,textarea,.no-print{display:none!important}article{box-shadow:none!important;border:none!important;background:#fff!important;padding:0!important;margin:0!important}.sheet{box-shadow:none!important;border:none!important;margin:0!important;padding:0!important;page-break-after:always}.sheet:last-of-type{page-break-after:auto}}`}</style>}
export function Sheet({org,title,period,sign,children}:{org?:string,title:string,period?:string,sign?:boolean,children:any}){
 const now=new Date(),roc=now.getFullYear()-1911
 return <SheetCtx.Provider value={{org,title,period,sign}}><section className="sheet" style={{fontFamily:kai,color:'#000',background:'#fff',padding:'30px 34px',margin:'18px 0',boxShadow:'0 1px 6px rgba(0,0,0,.18)',border:'1px solid #ddd'}}>
 <div style={{textAlign:'center',fontSize:'16pt',fontWeight:700,letterSpacing:2,lineHeight:1.4}}>{org||'團體名稱'}</div>
 <div style={{textAlign:'center',fontSize:'14pt',fontWeight:700,letterSpacing:4,lineHeight:1.5}}>{title}</div>
 <div style={{display:'flex',justifyContent:'space-between',gap:12,fontSize:'12pt',fontWeight:700,margin:'4px 0 8px'}}><span>製表日期：中華民國{roc}年{now.getMonth()+1}月{now.getDate()}日</span>{period&&<span>期間：{period}</span>}</div>
 {children}
 {sign&&<div style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:14,fontSize:'11pt',marginTop:30}}>{['團體負責人','秘書長','會計','出納','製表'].map(v=><span key={v}>{v}：<span style={{display:'inline-block',minWidth:72,borderBottom:'1px solid #000'}}>&nbsp;</span></span>)}</div>}
 </section></SheetCtx.Provider>}
export function DocSheet({org,title,children}:{org?:string,title:string,children:any}){
 return <section className="sheet" style={{fontFamily:kai,color:'#000',background:'#fff',padding:'36px 44px',margin:'18px 0',boxShadow:'0 1px 6px rgba(0,0,0,.18)',border:'1px solid #ddd',fontSize:'12.5pt',lineHeight:1.95}}>
 {org&&<div style={{textAlign:'center',fontSize:'16pt',fontWeight:700,letterSpacing:2,lineHeight:1.4}}>{org}</div>}
 <div style={{textAlign:'center',fontSize:'14pt',fontWeight:700,letterSpacing:3,lineHeight:1.6,marginBottom:14}}>{title}</div>
 {children}</section>}
export function Table({cols,rows,small}:{cols:string[],rows:(string|number)[][],small?:boolean}){
 const csv=()=>{
 const quote=(x:string|number)=>'"'+String(x).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"'
 const url=URL.createObjectURL(new Blob(['\ufeff'+[cols,...rows].map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='財務帳務-'+cols[0]+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
 const meta=useContext(SheetCtx)
 const total=(r:(string|number)[])=>/合計|總額|總計|淨額|小計|餘絀|平衡差額/.test(r.filter(v=>typeof v==='string').join(''))
 const excel=()=>{
 const esc=(x:string|number)=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const now=new Date(),roc=now.getFullYear()-1911,n=cols.length
 const cell=(v:string|number,t:boolean,last:boolean)=>typeof v==='number'?`<td style="text-align:right;mso-number-format:'#,##0';${t?'font-weight:bold;border-top:1px solid #000;':''}${last?'border-bottom:3px double #000;':''}">${v}</td>`:`<td style="${t?'font-weight:bold;border-top:1px solid #000;':''}${last?'border-bottom:3px double #000;':''}">${esc(v)}</td>`
 const head=meta?`<tr><td colspan="${n}" style="text-align:center;font-size:16pt;font-weight:bold">${esc(meta.org||'團體名稱')}</td></tr><tr><td colspan="${n}" style="text-align:center;font-size:14pt;font-weight:bold">${esc(meta.title)}</td></tr><tr><td colspan="${Math.ceil(n/2)}" style="font-size:12pt;font-weight:bold">製表日期：中華民國${roc}年${now.getMonth()+1}月${now.getDate()}日</td><td colspan="${Math.floor(n/2)}" style="text-align:right;font-size:12pt;font-weight:bold">${meta.period?'期間：'+esc(meta.period):''}</td></tr>`:''
 const sign=meta?.sign?`<tr><td colspan="${n}"></td></tr><tr>${['團體負責人：','秘書長：','會計：','出納：','製表：'].slice(0,Math.max(n,1)).map(v=>`<td>${v}</td>`).join('')}</tr>`:''
 const html=`<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><style>td{font-family:"標楷體","DFKai-SB",serif;font-size:11pt}th{font-family:"標楷體","DFKai-SB",serif;font-size:11pt;font-weight:bold;text-align:center;border-bottom:1.5px solid #000}</style></head><body><table>${head}<tr>${cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr>${rows.map((r,i)=>`<tr>${r.map(v=>cell(v,total(r),total(r)&&i===rows.length-1)).join('')}</tr>`).join('')}${sign}</table></body></html>`
 const url=URL.createObjectURL(new Blob(['\ufeff'+html],{type:'application/vnd.ms-excel;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download=(meta?meta.title:cols[0])+'.xls';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
 return <><div className={s.scroll}><table style={{width:'100%',borderCollapse:'collapse',fontFamily:kai,fontSize:small?'9.5pt':'11pt',color:'#000'}}>
 <thead><tr>{cols.map(c=><th key={c} style={{fontWeight:700,textAlign:'center',padding:'4px 8px',borderBottom:'1.5px solid #000',whiteSpace:'nowrap'}}>{c}</th>)}</tr></thead>
 <tbody>{rows.map((r,i)=>{const t=total(r);return <tr key={i} style={t?{fontWeight:700}:{}}>{r.map((v,j)=><td key={j} style={{padding:'3px 8px',textAlign:typeof v==='number'?'right':'left',fontVariantNumeric:'tabular-nums',whiteSpace:typeof v==='number'?'nowrap':'normal',borderTop:t?'1px solid #000':'none',borderBottom:t&&i===rows.length-1?'3px double #000':'none'}}>{typeof v==='number'?v.toLocaleString('zh-TW'):v}</td>)}</tr>})}</tbody></table></div>
 <p className="no-print">{rows.length} 筆　<button onClick={excel}>下載 Excel（格式化）</button>　<button onClick={csv}>下載 CSV</button></p></>}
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
