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
export type Cell={v:string|number,b?:boolean,a?:'left'|'center'|'right',span?:number,bb?:'thin'|'double',bt?:boolean,pct?:boolean}
export type RowCell=string|number|Cell
type Variant='std'|'surplus'|'settlement'
const SheetCtx=createContext<{org?:string,title:string,period?:string,sign?:boolean,variant?:Variant}|null>(null)
const kai='"標楷體","DFKai-SB","KaiTi","BiauKai",serif'
export function PrintStyle(){
 return <style>{`@page{size:A4 portrait;margin:0}
 @media print{body{background:#fff!important}header,footer,nav,button,select,input,textarea,a,.no-print{display:none!important}main{padding:0!important}article{box-shadow:none!important;border:none!important;background:#fff!important;padding:0!important;margin:0!important}.sheet{box-shadow:none!important;border:none!important;margin:0!important;padding:14mm 12mm!important;page-break-after:always}.sheet:last-of-type{page-break-after:auto}}`}</style>}
export function Sheet({org,title,period,sign,variant,children}:{org?:string,title:string,period?:string,sign?:boolean,variant?:Variant,children:any}){
 const v=variant||'std',now=new Date(),roc=now.getFullYear()-1911
 return <SheetCtx.Provider value={{org,title,period,sign,variant:v}}><section className="sheet" style={{fontFamily:kai,color:'#000',background:'#fff',padding:'30px 34px',margin:'18px 0',boxShadow:'0 1px 6px rgba(0,0,0,.18)',border:'1px solid #ddd'}}>
 {v==='surplus'?<><div style={{textAlign:'center',fontSize:'16pt',fontWeight:700,lineHeight:1.4}}>{org||'團體名稱'}</div>
 <div style={{textAlign:'center',fontSize:'14pt',fontWeight:700,lineHeight:1.5}}>{title}</div>
 <div style={{display:'flex',justifyContent:'space-between',gap:12,fontSize:'12pt',fontWeight:700,borderBottom:'1px solid #000',paddingBottom:2,margin:'2px 0 6px'}}><span>製表日期：中華民國{roc}年{now.getMonth()+1}月{now.getDate()}日</span>{period&&<span>期間：{period}</span>}<span>頁次：1</span></div></>
 :<><div style={{textAlign:'center',fontSize:'18pt',lineHeight:1.4}}>{org||'團體名稱'}</div>
 <div style={{textAlign:'center',fontSize:v==='settlement'?'18pt':'14pt',lineHeight:1.5}}>{title}</div>
 {period&&<div style={{textAlign:'center',fontSize:v==='settlement'?'12pt':'14pt',lineHeight:1.6,marginBottom:6}}>{period}</div>}</>}
 {children}
 {sign&&<div style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:14,fontSize:'12pt',marginTop:28}}>{['團體負責人','秘書長','會計','出納','製表'].map(x=><span key={x}>{x}：<span style={{display:'inline-block',minWidth:56}}>&nbsp;</span></span>)}</div>}
 </section></SheetCtx.Provider>}
export function DocSheet({org,title,children}:{org?:string,title:string,children:any}){
 return <section className="sheet" style={{fontFamily:kai,color:'#000',background:'#fff',padding:'36px 44px',margin:'18px 0',boxShadow:'0 1px 6px rgba(0,0,0,.18)',border:'1px solid #ddd',fontSize:'12.5pt',lineHeight:1.95}}>
 {org&&<div style={{textAlign:'center',fontSize:'16pt',fontWeight:700,letterSpacing:2,lineHeight:1.4}}>{org}</div>}
 <div style={{textAlign:'center',fontSize:'14pt',fontWeight:700,letterSpacing:3,lineHeight:1.6,marginBottom:14}}>{title}</div>
 {children}</section>}
const norm=(x:RowCell):Cell=>typeof x==='object'?x:{v:x}
export function Table({cols,head,rows,small,grid,money,widths,fontPt}:{cols:string[],head?:{label:string,span?:number,rowSpan?:number}[][],rows:RowCell[][],small?:boolean,grid?:boolean,money?:'dollar'|'acct',widths?:string[],fontPt?:number}){
 const plain=(x:RowCell)=>norm(x).v
 const csv=()=>{
 const quote=(x:RowCell)=>'"'+String(plain(x)).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"'
 const url=URL.createObjectURL(new Blob(['\ufeff'+[cols,...rows].map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='財務帳務-'+cols[0]+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
 const meta=useContext(SheetCtx)
 const total=(r:RowCell[])=>!grid&&/合計|總額|總計|淨額|小計|餘絀|平衡差額/.test(r.map(plain).filter(v=>typeof v==='string').join(''))
 const fmt=(c:Cell)=>{
  if(typeof c.v!=='number')return c.v
  if(c.pct)return (c.v*100).toFixed(2)+' %'
  if(money==='dollar')return c.v===0?'$ -':(c.v<0?'-$':'$')+Math.abs(c.v).toLocaleString('zh-TW')
  if(money==='acct')return c.v===0?'-':c.v.toLocaleString('zh-TW')
  return c.v.toLocaleString('zh-TW')}
 const pt=fontPt||(small?9.5:12)
 const excel=()=>{
 const esc=(x:string|number)=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const now=new Date(),roc=now.getFullYear()-1911,n=cols.length,v=meta?.variant||'std'
 const numFmt=money==='dollar'?'"$"#,##0;[Red]-"$"#,##0':money==='acct'?'_-* #,##0_-;-* #,##0_-;_-* "-"??_-;_-@_-':'#,##0'
 const bd=(c:Cell,first:boolean,last:boolean,top:boolean,bot:boolean)=>{
  if(!grid)return (c.bt||top?'border-top:1px solid #000;':'')+(c.bb==='double'?'border-bottom:3px double #000;':c.bb==='thin'||bot?'border-bottom:1px solid #000;':'')
  return `border-top:${top?'2px':'1px'} solid #000;border-bottom:${bot?'2px':'1px'} solid #000;border-left:${first?'2px':'1px'} solid #000;border-right:${last?'2px':'1px'} solid #000;`}
 const cell=(x:RowCell,t:boolean,lastRow:boolean,first:boolean,last:boolean,top:boolean)=>{
  const c=norm(x),bold=c.b||t
  const align=c.a||(typeof c.v==='number'?'right':'left')
  const mf=typeof c.v==='number'?`mso-number-format:'${c.pct?'0.00%':numFmt}';`:''
  return `<td${c.span&&c.span>1?` colspan="${c.span}"`:''} style="text-align:${align};${mf}${bold?'font-weight:bold;':''}${bd(c,first,last,top,lastRow)}">${esc(c.v)}</td>`}
 const rowHtml=(r:RowCell[],i:number)=>{
  const t=total(r),lastRow=grid?i===rows.length-1:t&&i===rows.length-1
  let col=0
  return `<tr>${r.map(x=>{const c=norm(x),first=col===0;col+=c.span||1;return cell(x,t,lastRow,first,col>=n,!!grid&&i===0)}).join('')}</tr>`}
 const headRows:{label:string,span?:number,rowSpan?:number}[][]=head||[cols.map(c=>({label:c}))]
 const headHtml=headRows.map((hr,hi)=>{let col=0;return `<tr>${hr.map(h=>{const first=col===0;col+=h.span||1;return `<th${h.span&&h.span>1?` colspan="${h.span}"`:''}${h.rowSpan&&h.rowSpan>1?` rowspan="${h.rowSpan}"`:''} style="text-align:center;${grid?`border-top:${hi===0?'2px':'1px'} solid #000;border-bottom:1px solid #000;border-left:${first?'2px':'1px'} solid #000;border-right:${col>=n?'2px':'1px'} solid #000;`:'border-bottom:1.5px solid #000;'}">${esc(h.label)}</th>`}).join('')}</tr>`}).join('')
 const orgPt=v==='surplus'?16:18,titlePt=v==='settlement'?18:14
 const titleBlock=meta?`<tr><td colspan="${n}" style="text-align:center;font-size:${orgPt}pt;${v==='surplus'?'font-weight:bold;':''}">${esc(meta.org||'團體名稱')}</td></tr><tr><td colspan="${n}" style="text-align:center;font-size:${titlePt}pt;${v==='surplus'?'font-weight:bold;':''}">${esc(meta.title)}</td></tr>`+(v==='surplus'
  ?`<tr><td colspan="${Math.max(1,Math.floor(n/3))}" style="font-size:12pt;font-weight:bold;border-bottom:1px solid #000">製表日期：中華民國${roc}年${now.getMonth()+1}月${now.getDate()}日</td><td colspan="${Math.max(1,n-Math.floor(n/3)-1)}" style="text-align:center;font-size:12pt;font-weight:bold;border-bottom:1px solid #000">${meta.period?'期間：'+esc(meta.period):''}</td><td style="text-align:right;font-size:12pt;font-weight:bold;border-bottom:1px solid #000">頁次：1</td></tr>`
  :meta.period?`<tr><td colspan="${n}" style="text-align:center;font-size:${v==='settlement'?12:14}pt">${esc(meta.period)}</td></tr>`:''):''
 const sign=meta?.sign?`<tr><td colspan="${n}"></td></tr><tr>${['團體負責人：','秘書長：','會計：','出納：','製表：'].map((x,i)=>`<td${i===4&&n>5?` colspan="${n-4}"`:''}>${x}</td>`).join('')}</tr>`:''
 const colgroup=widths?`<colgroup>${widths.map(w=>`<col style="width:${w}">`).join('')}</colgroup>`:''
 const html=`<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><style>td{font-family:"標楷體","DFKai-SB",serif;font-size:${pt}pt}th{font-family:"標楷體","DFKai-SB",serif;font-size:${pt}pt;${grid?'':'font-weight:bold;'}}</style></head><body><table>${colgroup}${titleBlock}${headHtml}${rows.map(rowHtml).join('')}${sign}</table></body></html>`
 const url=URL.createObjectURL(new Blob(['\ufeff'+html],{type:'application/vnd.ms-excel;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download=(meta?meta.title:cols[0])+'.xls';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
 const headRows:{label:string,span?:number,rowSpan?:number}[][]=head||[cols.map(c=>({label:c}))]
 return <><div className={s.scroll}><table style={{width:'100%',borderCollapse:'collapse',fontFamily:kai,fontSize:pt+'pt',color:'#000',border:grid?'2.5px solid #000':'none'}}>
 {widths&&<colgroup>{widths.map((w,i)=><col key={i} style={{width:w}}/>)}</colgroup>}
 <thead>{headRows.map((hr,hi)=><tr key={hi}>{hr.map((h,i)=><th key={i} colSpan={h.span} rowSpan={h.rowSpan} style={{fontWeight:grid?400:700,textAlign:'center',padding:'3px 6px',whiteSpace:'nowrap',border:grid?'1px solid #000':'none',borderBottom:grid?'1px solid #000':'1.5px solid #000'}}>{h.label}</th>)}</tr>)}</thead>
 <tbody>{rows.map((r,i)=>{const t=total(r);return <tr key={i}>{r.map((x,j)=>{const c=norm(x);return <td key={j} colSpan={c.span} style={{padding:'2px 6px',textAlign:c.a||(typeof c.v==='number'?'right':'left'),fontWeight:c.b||t?700:400,fontVariantNumeric:'tabular-nums',whiteSpace:typeof c.v==='number'?'nowrap':'normal',border:grid?'1px solid #000':'none',borderTop:c.bt||t?'1px solid #000':grid?'1px solid #000':'none',borderBottom:c.bb==='double'?'3px double #000':c.bb==='thin'?'1px solid #000':t&&i===rows.length-1?'3px double #000':grid?'1px solid #000':'none'}}>{fmt(c)}</td>})}</tr>})}</tbody></table></div>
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
