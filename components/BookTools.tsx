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
 return <style>{`.sheet th{background:#fff!important}.sheet td,.sheet th{line-height:1.35!important}
 @page{size:A4 portrait;margin:12mm}
 @media print{body{background:#fff!important}header,footer,nav,button,select,input,textarea,a,.no-print{display:none!important}main{padding:0!important}article{box-shadow:none!important;border:none!important;background:#fff!important;padding:0!important;margin:0!important}.sheet{box-shadow:none!important;border:none!important;margin:0!important;padding:0!important;page-break-after:always;break-inside:avoid;zoom:.9}.sheet:last-of-type{page-break-after:auto}.sheet td,.sheet th{padding:0 6px!important;line-height:1.25!important}}`}</style>}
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

export type XCell={v:string|number,b?:boolean,align?:'left'|'center'|'right',span?:number,rowSpan?:number,bt?:string,bb?:string,bl?:string,br?:string,numFmt?:string,fontPt?:number}
const crcTable=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[i]=c>>>0}return t})()
const crc32=(data:Uint8Array)=>{let c=0xFFFFFFFF;for(const b of data)c=crcTable[(c^b)&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function zipStore(files:[string,string][]):Uint8Array{
 const enc=new TextEncoder(),chunks:Uint8Array[]=[],central:Uint8Array[]=[];let offset=0
 const u16=(n:number)=>new Uint8Array([n&255,(n>>8)&255]),u32=(n:number)=>new Uint8Array([n&255,(n>>8)&255,(n>>16)&255,(n>>24)&255])
 const cat=(...a:Uint8Array[])=>{const o=new Uint8Array(a.reduce((s,x)=>s+x.length,0));let p=0;for(const x of a){o.set(x,p);p+=x.length}return o}
 for(const [name,text] of files){
  const data=enc.encode(text),nm=enc.encode(name),crc=crc32(data)
  const local=cat(u32(0x04034b50),u16(20),u16(0x800),u16(0),u16(0),u16(0x21),u32(crc),u32(data.length),u32(data.length),u16(nm.length),u16(0),nm,data)
  chunks.push(local)
  central.push(cat(u32(0x02014b50),u16(20),u16(20),u16(0x800),u16(0),u16(0),u16(0x21),u32(crc),u32(data.length),u32(data.length),u16(nm.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(offset),nm))
  offset+=local.length}
 const cd=cat(...central)
 return cat(...chunks,cd,u32(0x06054b50),u16(0),u16(0),u16(files.length),u16(files.length),u32(cd.length),u32(offset),u16(0))}
export function buildXlsx(grid:XCell[][],widths:number[]):Uint8Array{
 const esc=(x:string)=>x.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const fonts:string[]=[],fontIds=new Map<string,number>(),borders:string[]=[],borderIds=new Map<string,number>(),numFmts:string[]=[],numFmtIds=new Map<string,number>(),xfs:string[]=[],xfIds=new Map<string,number>()
 const fontId=(sz:number,b:boolean)=>{const k=sz+'|'+b;if(!fontIds.has(k)){fontIds.set(k,fonts.length);fonts.push(`<font><name val="標楷體"/>${b?'<b/>':''}<sz val="${sz}"/></font>`)}return fontIds.get(k)!}
 const borderId=(c:XCell)=>{const mk=(tag:string,s?:string)=>s?`<${tag} style="${s}"><color auto="1"/></${tag}>`:`<${tag}/>`
  const k=[c.bl,c.br,c.bt,c.bb].join('|');if(!borderIds.has(k)){borderIds.set(k,borders.length);borders.push(`<border>${mk('left',c.bl)}${mk('right',c.br)}${mk('top',c.bt)}${mk('bottom',c.bb)}<diagonal/></border>`)}return borderIds.get(k)!}
 const numFmtId=(f?:string)=>{if(!f)return 0;if(!numFmtIds.has(f)){const id=164+numFmts.length;numFmtIds.set(f,id);numFmts.push(`<numFmt numFmtId="${id}" formatCode="${esc(f)}"/>`)}return numFmtIds.get(f)!}
 const xfId=(c:XCell)=>{const align=c.align||(typeof c.v==='number'?'right':'left')
  const k=[c.fontPt||12,!!c.b,c.bl,c.br,c.bt,c.bb,c.numFmt||'',align].join('|')
  if(!xfIds.has(k)){xfIds.set(k,xfs.length);xfs.push(`<xf numFmtId="${numFmtId(c.numFmt)}" fontId="${fontId(c.fontPt||12,!!c.b)}" fillId="0" borderId="${borderId(c)}" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${align}" vertical="center" wrapText="1"/></xf>`)}return xfIds.get(k)!}
 const colName=(i:number)=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s}
 const merges:string[]=[],rowXml:string[]=[],occupied=new Set<string>()
 grid.forEach((row,ri)=>{
  let col=0;const cells:string[]=[]
  for(const c of row){
   while(occupied.has(ri+':'+col))col++
   const span=c.span||1,rowSpan=c.rowSpan||1,ref=colName(col)+(ri+1)
   if(span>1||rowSpan>1)merges.push(`<mergeCell ref="${ref}:${colName(col+span-1)}${ri+rowSpan}"/>`)
   for(let dr=0;dr<rowSpan;dr++)for(let dc=0;dc<span;dc++)if(dr||dc)occupied.add((ri+dr)+':'+(col+dc))
   const xf=xfId(c)
   cells.push(typeof c.v==='number'?`<c r="${ref}" s="${xf}"><v>${c.v}</v></c>`:`<c r="${ref}" s="${xf}" t="inlineStr"><is><t xml:space="preserve">${esc(String(c.v))}</t></is></c>`)
   col+=span}
  const ht=Math.max(...row.map(c=>c.fontPt||12),12)*1.45
  rowXml.push(`<row r="${ri+1}" ht="${ht.toFixed(1)}" customHeight="1">${cells.join('')}</row>`)})
 const sheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${colName(widths.length-1)}${grid.length}"/><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w.toFixed(1)}" customWidth="1"/>`).join('')}</cols><sheetData>${rowXml.join('')}</sheetData>${merges.length?`<mergeCells count="${merges.length}">${merges.join('')}</mergeCells>`:''}<printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="1"/></worksheet>`
 const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${numFmts.length?`<numFmts count="${numFmts.length}">${numFmts.join('')}</numFmts>`:''}<fonts count="${fonts.length}">${fonts.join('')}</fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="${borders.length}">${borders.join('')}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`
 return zipStore([
  ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
  ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
  ['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="報表" sheetId="1" r:id="rId1"/></sheets></workbook>'],
  ['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
  ['xl/worksheets/sheet1.xml',sheet],['xl/styles.xml',styles]])}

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
  const now=new Date(),roc=now.getFullYear()-1911,n=cols.length,v=meta?.variant||'std'
  const numFmt=money==='dollar'?'\"$\"#,##0;[Red]-\"$\"#,##0':money==='acct'?'_-* #,##0_-;-* #,##0_-;_-* \"-\"??_-;_-@_-':'#,##0'
  const gridCells:XCell[][]=[]
  if(meta){
   const orgPt=v==='surplus'?16:18,titlePt=v==='settlement'?18:14
   gridCells.push([{v:meta.org||'團體名稱',span:n,align:'center',fontPt:orgPt,b:v==='surplus'}])
   gridCells.push([{v:meta.title,span:n,align:'center',fontPt:titlePt,b:v==='surplus'}])
   if(v==='surplus'){const d=Math.max(2,Math.round(n*0.4))
    gridCells.push([{v:`製表日期：中華民國${roc}年${now.getMonth()+1}月${now.getDate()}日`,span:d,fontPt:12,b:true,bb:'thin'},
     {v:meta.period?'期間：'+meta.period:'',span:Math.max(1,n-d-1),align:'center',fontPt:12,b:true,bb:'thin'},
     {v:'頁次：1',align:'right',fontPt:12,b:true,bb:'thin'}])}
   else if(meta.period)gridCells.push([{v:meta.period,span:n,align:'center',fontPt:v==='settlement'?12:14}])}
  const headRowsX:{label:string,span?:number,rowSpan?:number}[][]=head||[cols.map(c=>({label:c}))]
  headRowsX.forEach((hr,hi)=>{let col=0;gridCells.push(hr.map(h=>{const first=col===0;col+=h.span||1
   return {v:h.label,span:h.span,rowSpan:h.rowSpan,align:'center' as const,fontPt:pt,b:!grid,
    bt:grid?(hi===0?'medium':'thin'):undefined,bb:grid?'thin':'medium',
    bl:grid?(first?'medium':'thin'):undefined,br:grid?(col>=n?'medium':'thin'):undefined}}))})
  rows.forEach((r,i)=>{const t=total(r);let col=0
   gridCells.push(r.map(x=>{const c=norm(x),first=col===0;col+=c.span||1;const last=col>=n,lastRow=i===rows.length-1
    return {v:c.v,span:c.span,align:c.a||(typeof c.v==='number'?'right':'left') as 'left'|'center'|'right',fontPt:pt,b:!!(c.b||t),
     numFmt:typeof c.v==='number'?(c.pct?'0.00%':numFmt):undefined,
     bt:grid?(i===0?'thin':'thin'):(c.bt||t?'thin':undefined),
     bb:grid?(lastRow?'medium':'thin'):(c.bb==='double'?'double':c.bb==='thin'?'thin':t&&lastRow?'double':undefined),
     bl:grid?(first?'medium':'thin'):undefined,br:grid?(last?'medium':'thin'):undefined}}))})
  if(meta?.sign){gridCells.push([{v:'',span:n,fontPt:12}])
   gridCells.push([{v:'團體負責人：　　　　　　秘書長：　　　　　　會計：　　　　　　出納：　　　　　　製表：',span:n,fontPt:12}])}
  const colWidths=widths?widths.map(w=>Math.max(6,parseFloat(w)/100*118)):cols.map(()=>Math.max(12,118/n))
  const bytes=buildXlsx(gridCells,colWidths)
  const url=URL.createObjectURL(new Blob([bytes.buffer as ArrayBuffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
  const a=document.createElement('a');a.href=url;a.download=(meta?meta.title:cols[0])+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
 const headRows:{label:string,span?:number,rowSpan?:number}[][]=head||[cols.map(c=>({label:c}))]
 return <><div className={s.scroll}><table style={{width:'100%',borderCollapse:'collapse',fontFamily:kai,fontSize:pt+'pt',color:'#000',border:grid?'2.5px solid #000':'none'}}>
 {widths&&<colgroup>{widths.map((w,i)=><col key={i} style={{width:w}}/>)}</colgroup>}
 <thead>{headRows.map((hr,hi)=><tr key={hi}>{hr.map((h,i)=><th key={i} colSpan={h.span} rowSpan={h.rowSpan} style={{fontWeight:grid?400:700,textAlign:'center',padding:'3px 6px',whiteSpace:'nowrap',border:grid?'1px solid #000':'none',borderBottom:grid?'1px solid #000':'1.5px solid #000'}}>{h.label}</th>)}</tr>)}</thead>
 <tbody>{rows.map((r,i)=>{const t=total(r);return <tr key={i}>{r.map((x,j)=>{const c=norm(x);return <td key={j} colSpan={c.span} style={{padding:'2px 6px',textAlign:c.a||(typeof c.v==='number'?'right':'left'),fontWeight:c.b||t?700:400,fontVariantNumeric:'tabular-nums',whiteSpace:typeof c.v==='number'||String(c.v).length<=4?'nowrap':'normal',border:grid?'1px solid #000':'none',borderTop:c.bt||t?'1px solid #000':grid?'1px solid #000':'none',borderBottom:c.bb==='double'?'4px double #000':c.bb==='thin'?'1px solid #000':t&&i===rows.length-1?'4px double #000':grid?'1px solid #000':'none'}}>{fmt(c)}</td>})}</tr>})}</tbody></table></div>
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
