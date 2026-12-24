import {useState} from 'react'
import {Book,Entry,report} from '@/lib/books'
import {cashQueue,starts,ends,remaining} from '@/lib/work32'
import {title} from '@/lib/ledger31'
import {Table} from './BookTools'
import s from '@/styles/Books.module.css'
export function Info32({book,e,change}:{book:Book,e:Entry,change:(v:Partial<Entry>)=>void}){
 const [msg,say]=useState('')
 async function attach(f:File){
 try{
 if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>6000000)throw Error()
 const img=await createImageBitmap(f),scale=Math.min(1,1000/Math.max(img.width,img.height))
 const cv=document.createElement('canvas');cv.width=img.width*scale;cv.height=img.height*scale
 cv.getContext('2d')!.drawImage(img,0,0,cv.width,cv.height);img.close()
 const picture=cv.toDataURL('image/jpeg',0.75)
 if(picture.length>240000)throw Error()
 change({picture});say('已加入憑證，送審時一併儲存。')
 }catch{say('無法加入，請縮小圖片再試。')}
 }
 return <>
 {starts.includes(e.type)&&<div className={s.grid}><label>同工、小組或案件代號（必填，請用代號）<input value={e.party||''} onChange={v=>change({party:v.target.value})}/></label><label>預定結清日（選填）<input type="date" value={e.due||''} onChange={v=>change({due:v.target.value})}/></label></div>}
 {(ends[e.type]||e.type==='調整傳票')&&<label>關聯原單（必選，請選當初那一筆）<select value={e.source||''} onChange={v=>change({source:v.target.value})}><option value="">選取已入帳原單</option>
 {book.rows.filter(z=>z.status==='已入帳'&&(e.type==='調整傳票'||ends[e.type]?.includes(z.type))).map(z=><option key={z.id} value={z.id}>{z.date} {z.party} {z.note} {e.type!=='調整傳票'?'可結 '+remaining(book,z,e.id):''}</option>)}</select></label>}
 {e.type==='奉獻'&&<label>清點人（兩位）<input aria-label="清點人" placeholder="例如王小明、李小華" maxLength={40} value={e.counters||''} onChange={v=>change({counters:v.target.value})}/><span>主日奉獻由兩位同工清點簽名，填兩位姓名。</span></label>}
 <div className={s.grid}><label>原始憑證編號<input aria-label="原始憑證編號" placeholder="看原單右上角，沒有可留白" maxLength={64} value={e.ref||''} onChange={v=>change({ref:v.target.value})}/><span>照原單抄寫，不用自編；無單號可留白。</span></label>
 {(['occurred','paid','settled'] as const).map((k,i)=>[['支出','請款','同工代墊','預支核銷'],['支出','歸還代墊','預支款','小組預支','慈惠借款'],['預支核銷']][i].includes(e.type)&&<label key={k}>{['費用發生日','實付日','核銷日'][i]}（選填，預設入帳日）<input type="date" value={e[k]||''} onChange={v=>change({[k]:v.target.value})}/></label>)}</div>
 <details><summary>附上收據或發票（選填）</summary><p>送出後本帳同工可檢視，快照也會保留。</p>
 <input type="file" accept="image/png,image/jpeg,image/webp" onChange={v=>{const f=v.target.files?.[0];if(f)void attach(f)}}/>{msg}
 {e.picture&&<><img width="180" src={e.picture} alt="附件預覽"/><button onClick={()=>change({picture:''})}>移除圖片</button></>}</details></>
}
export function Tracking({book}:{book:Book}){
 const data=book.rows.filter(z=>starts.includes(z.type)&&z.status==='已入帳')
 return <article><h2>代墊、預支及借款</h2><p>可結金額已扣除送審中的還款。請從日常作帳選擇歸還、核銷或收回，連結原單。</p>
 {starts.map(k=><details key={k} open={data.some(z=>z.type===k)}><summary>{k} · {data.filter(z=>z.type===k).length} 筆</summary>
 <Table cols={['日期','同工／小組','摘要','原額','已結','待審','可結','期限']} rows={data.filter(z=>z.type===k).map(z=>{
 const paid=book.rows.filter(v=>v.source===z.id&&ends[v.type]&&v.status==='已入帳').reduce((n,t)=>n+t.amount,0)
 return [z.date,z.party||'',z.note,z.amount,paid,z.amount-paid-remaining(book,z),remaining(book,z),z.due||'—']})}/></details>)}
 <h2>零用金待撥補</h2><p>依現金支出與請款先後，扣除已入帳的零用金撥補。複合傳票及一般轉帳請另查零用金分類帳。</p>
 <Table cols={['待補日期','摘要','待補金額']} rows={cashQueue(book).map(t=>[t.date,t.note,t.left])}/><h2>零用金撥補</h2><p>按實際提款日登錄銀行轉現金，不重列支出。</p>
 <Table cols={['日期','摘要','現金支出','銀行撥補']} rows={book.rows.filter(z=>z.status==='已入帳'&&(z.type==='零用金撥補'||(z.via==='現金'&&['支出','請款'].includes(z.type)))).map(z=>[z.date,z.note,z.type==='零用金撥補'?0:z.amount,z.type==='零用金撥補'?z.amount:0])}/></article>
}
export function Compare({a,b,m}:{a:Book,b:Book,m:string}){
 const x=report(a,m),y=report(b,m)
 const rows=Array.from(new Set([...Object.keys(x.flow),...Object.keys(y.flow)])).map(k=>[title(k),x.flow[k]||0,y.flow[k]||0,(y.flow[k]||0)-(x.flow[k]||0)]).filter(z=>z[3])
 return <article><h2>{m} 報表版本比較</h2><p>借方為正、貸方為負，只顯示有變動項目。</p><Table cols={['科目','快照','目前','變動']} rows={[...rows,['本月餘絀',x.inc-x.out,y.inc-y.out,y.inc-y.out-x.inc+x.out]]}/></article>
}
export async function readBank(file:File,m:string){
 if(file.size>5000000)throw Error()
 const XLSX=await import('xlsx')
 const wb=XLSX.read(await file.arrayBuffer(),{type:'array',sheetRows:20000})
 const grid=XLSX.utils.sheet_to_json<string[]>(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false,defval:''})
 const start=grid.findIndex(row=>['異動日','摘要','支出金額','收入金額','餘額'].every((t,i)=>row[i]?.trim()===t))
 if(start<0)throw Error()
 const amount=(v:string)=>Number(String(v||'0').replaceAll(',',''))
 const result:string[]=[]
 for(const row of grid.slice(start+1)){
 const d=String(row[0]).trim().match(/^(\d{3,4})[\/-](\d{1,2})[\/-](\d{1,2})$/)
 if(!d)continue
 const date=(Number(d[1])+(d[1].length===3?1911:0))+'-'+d[2].padStart(2,'0')+'-'+d[3].padStart(2,'0')
 if(date.startsWith(m+'-'))result.push([date,amount(row[3])-amount(row[2]),amount(row[4])].join(','))
 }
 if(!result.length)throw Error()
 return result.join('\n')
}