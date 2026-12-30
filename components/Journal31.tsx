import {readBank} from './Work32'
import {useState} from 'react'
import {codes,group,journalLines,ledger,matchBank,title,validLines,sum,type Line,type Bank} from '@/lib/ledger31'
import {Table} from './BookTools'
import s from '@/styles/Books.module.css'
type Result=ReturnType<typeof ledger>
export function Split({items,onChange}:{items:Line[],onChange:(a:Line[])=>void}){
 const values:Line[]=items.length?items:[['',0],['',0]]
 const edit=(i:number,row:Line)=>onChange(values.map((v,j)=>j===i?row:v))
 return <><p>每行選擇科目，填借方或貸方其中一欄。資產增加填借方，負債增加填貸方。科目代碼請依事務所科目表。</p>
 <datalist id="codes31">{Object.entries(codes).map(([k,n])=><option key={k} value={k}>{n}</option>)}</datalist>
 {values.map(([k,n],i)=><div className={s.grid} key={i}>
 <label>科目 {codes[k]||''}<input list="codes31" value={k} placeholder="例如 1110" onChange={e=>edit(i,[e.target.value.trim().toUpperCase(),n])}/></label>
 <label>借方<input type="number" min="0" value={n>0?n:''} onChange={e=>edit(i,[k,Math.abs(Number(e.target.value))])}/></label>
 <label>貸方<input type="number" min="0" value={n<0?-n:''} onChange={e=>edit(i,[k,-Math.abs(Number(e.target.value))])}/></label>
 <button disabled={values.length<=2} onClick={()=>onChange(values.filter((_,j)=>i!==j))}>移除此行</button></div>)}
 <button onClick={()=>onChange([...values,['',0]])}>增加一行</button>　借 {sum(values)} ／ 貸 {values.reduce((a,v)=>a+Math.max(-v[1],0),0)}　{validLines(values)?'平衡':'請檢查代碼和借貸差額'}</>
}
function parse(text:string):Bank[]{
 return text.trim()?text.trim().split(/\r?\n/).map(line=>{
 const parts=line.split(/[,\t]/).map(v=>v.trim())
 if(parts.length!==3||!parts[1]||!parts[2])throw Error('每列請輸入日期、增減金額、餘額。')
 return [parts[0],Number(parts[1]),Number(parts[2])]
 }):[]
}
export function BankReview({r,m,submit,busy}:{r:Result,m:string,submit:(v:object)=>void,busy:boolean}){
 const [text,set]=useState(['','']),[checked,tick]=useState(false)
 const [local,setLocal]=useState(false)
 const data:Bank[][]=[]
 let ready=true
 return <section><p>逐行貼入銀行對帳單：日期、收支及交易後餘額。支出加負號，金額不加千分位。系統按日期與金額一對一勾稽，並驗算每筆餘額。</p>
 {['1110','1111'].map((k,i)=>{
 let info
 try{data[i]=parse(text[i]);info=matchBank(r,k,data[i],m)}
 catch(e){ready=false}
 if(!info||info.problems.length)ready=false
 return <details key={k} open={!!r.details.find(t=>t.account===k)}><summary>{title(k)}　期初 {r.opening[k]||0}　期末 {r.bal[k]||0}　{info?'配對 '+info.pairs.length+' 筆，差異 '+info.problems.length+' 項':'格式錯誤'}</summary>
 <label>讀取銀行 XLS（本機預覽）<input type="file" accept=".xls,.xlsx" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;try{const rows=await readBank(f,m);set(v=>v.map((z,j)=>i===j?rows:z));tick(false);setLocal(true)}catch{alert('請確認月份和銀行明細格式。')}}}/></label>
 <textarea aria-label={title(k)} style={{width:'100%',border:'1px solid #acb7ad',padding:10}} rows={4} placeholder={m+'-01,3000,3000'} value={text[i]} onChange={e=>{set(text.map((v,j)=>j===i?e.target.value:v));tick(false)}}/>
 {info?.problems.map((v,j)=><p key={j}>{v}</p>)}{info?.duplicates.map((v,j)=><p key={j} className={s.notice}>同日同額 {v}，須另核對交易歸屬。</p>)}{info?.pairs.map((v,j)=><p key={j}>{v}</p>)}</details>})}
 <label style={{display:'flex',alignItems:'center'}}><input type="checkbox" checked={checked} onChange={e=>tick(e.target.checked)}/>已確認現金實點、全部銀行全月範圍及同額交易歸屬</label>
 <button disabled={busy||!ready||!checked} onClick={()=>submit({normal:data[0],special:data[1],confirmed:checked})}>確認對帳</button></section>
}
export function Reports({r}:{r:Result}){
 const names=Object.keys(r.bal).sort()
 const [k,pick]=useState('1105')
 const selected=names.includes(k)?k:names[0]
 let bal=r.opening[selected]||0
 const movements=r.details.filter(x=>x.account===selected).map(t=>[t.date,t.note,Math.max(0,t.amount),Math.max(0,-t.amount),bal+=t.amount])
 const total=r.details.reduce((a,t)=>a+Math.max(t.amount,0),0)
 return <><article><h2>日記帳</h2><Table cols={['日期','摘要','科目','借方','貸方']} rows={r.details.map(t=>[t.date,t.note,title(t.account),Math.max(t.amount,0),Math.max(-t.amount,0)])}/><p>借貸各 {total.toLocaleString()} 元</p></article>
 <article><h2>總分類帳</h2><select aria-label="科目" value={selected} onChange={v=>pick(v.target.value)}>{names.map(n=><option key={n} value={n}>{title(n)}</option>)}</select>
 <p>月初 {r.opening[selected]||0}　正數為借餘，負數為貸餘</p><Table cols={['異動日期','摘要','借','貸','餘額']} rows={movements}/><p>期末 {bal.toLocaleString()}</p></article>
 <article><h2>收支餘絀表</h2><Table cols={['本月類別','科目','金額']} rows={[...names.filter(n=>['收入','支出'].includes(group(n))).map(n=>[group(n),title(n),(r.flow[n]||0)*(group(n)==='收入'?-1:1)]),['合計','收入',r.inc],['合計','支出',r.out],['合計','餘絀',r.inc-r.out]]}/></article>
 <article><h2>資產負債表</h2><Table cols={['期末類別','科目','金額']} rows={[...names.filter(n=>!['收入','支出'].includes(group(n))).map(n=>[group(n),title(n),r.bal[n]*(group(n)==='資產'?1:-1)]),['合計','資產',r.assets],['合計','負債',r.liability],['合計','基金與淨值',r.funds],['累計','未結轉餘絀',r.earned],['合計','負債及淨值',r.liability+r.funds+r.earned],['檢核','平衡差額',r.diff]]}/></article></>
}
export function Annual({book}:{book:any}){
 const years:string[]=[...new Set<string>(book.rows.map((z:any)=>z.date.slice(0,4)))].sort()
 const [y,setY]=useState<string>(years[years.length-1]||String(new Date().getFullYear()))
 const [org,setOrg]=useState(()=>typeof window==='undefined'?'':localStorage.getItem('nk-org')||'')
 const [budget,setBudget]=useState<Record<string,number>>(()=>{try{return typeof window==='undefined'?{}:JSON.parse(localStorage.getItem('nk-budget-'+y)||'{}')}catch{return{}}})
 const r=ledger(book,y+'-12')
 const flow:Record<string,number>={}
 for(const e of book.rows.filter((z:any)=>z.status==='已入帳'&&z.date.startsWith(y)))for(const [k,n] of journalLines(e))flow[k]=(flow[k]||0)+n
 const names=Object.keys(flow).sort()
 const inc=names.filter(n=>group(n)==='收入'),out=names.filter(n=>group(n)==='支出')
 const amt=(n:string)=>flow[n]*(group(n)==='收入'?-1:1)
 const tot=(a:string[])=>a.reduce((s,n)=>s+amt(n),0)
 const bud=(n:string)=>budget[n]||0
 const setB=(n:string,v:number)=>{const b={...budget,[n]:v};setBudget(b);localStorage.setItem('nk-budget-'+y,JSON.stringify(b))}
 const row=(n:string)=>[title(n),amt(n),bud(n),Math.max(amt(n)-bud(n),0),Math.max(bud(n)-amt(n),0)]
 const roc=Number(y)-1911
 const fund=(k:string)=>-(r.bal[k]||0)
 const fundFlow=(k:string)=>-(flow[k]||0)
 return <article><h2>年度決算（社會局會計報告）</h2>
 <p>依社會團體財務處理辦法第12條產出四表：收支決算表、資產負債表、財產目錄、基金收支表。預算數請逐科填入（存本機瀏覽器），列印前填團體名稱。</p>
 <label>團體名稱<input value={org} onChange={e=>{setOrg(e.target.value);localStorage.setItem('nk-org',e.target.value)}} placeholder="例如社團法人○○協會"/></label>
 <label>年度<select value={y} onChange={e=>{setY(e.target.value);try{setBudget(JSON.parse(localStorage.getItem('nk-budget-'+e.target.value)||'{}'))}catch{setBudget({})}}}>{[...new Set([...years,String(new Date().getFullYear())])].sort().map(v=><option key={v} value={v}>民國{Number(v)-1911}年（{v}）</option>)}</select></label>
 <h3>{org||'團體名稱'}　收支決算表</h3><p>中華民國{roc}年1月1日至{roc}年12月31日止</p>
 {[...inc,...out].map(n=><label key={n}>{title(n)} 預算數<input type="number" value={bud(n)||''} onChange={e=>setB(n,Number(e.target.value)||0)}/></label>)}
 <Table cols={['科目','決算數','預算數','增加','減少']} rows={[...inc.map(row),['收入合計',tot(inc),inc.reduce((s,n)=>s+bud(n),0),'',''],...out.map(row),['支出合計',tot(out),out.reduce((s,n)=>s+bud(n),0),'',''],['本期餘絀',tot(inc)-tot(out),'','','']]}/>
 <h3>{org||'團體名稱'}　資產負債表</h3><p>中華民國{roc}年12月31日</p>
 <Table cols={['類別','科目','金額']} rows={[...Object.keys(r.bal).sort().filter(n=>!['收入','支出'].includes(group(n))).map(n=>[group(n),title(n),r.bal[n]*(group(n)==='資產'?1:-1)]),['合計','資產',r.assets],['合計','負債',r.liability],['合計','基金及淨值',r.funds],['累計','未結轉餘絀',r.earned],['合計','負債、基金暨餘絀',r.liability+r.funds+r.earned],['檢核','平衡差額',r.diff]]}/>
 <h3>{org||'團體名稱'}　財產目錄</h3><p>中華民國{roc}年12月31日。固定資產明細（編號、購置日期、折舊、存放地點）須另備財產登記簿，本表列帳面總額。</p>
 <Table cols={['會計科目','財產名稱','淨值']} rows={[['1500','固定資產',r.bal['1500']||0],['合計','',r.bal['1500']||0]]}/>
 <h3>{org||'團體名稱'}　基金收支表</h3><p>中華民國{roc}年1月1日至{roc}年12月31日止</p>
 <Table cols={['科目','年初餘額','本年增減','年末餘額']} rows={[['3110 基金',fund('3110')-fundFlow('3110'),fundFlow('3110'),fund('3110')],['3110A 指定基金',fund('3110A')-fundFlow('3110A'),fundFlow('3110A'),fund('3110A')],['3111 準備基金孳息',fund('3111')-fundFlow('3111'),fundFlow('3111'),fund('3111')],['合計',fund('3110')+fund('3110A')+fund('3111')-fundFlow('3110')-fundFlow('3110A')-fundFlow('3111'),fundFlow('3110')+fundFlow('3110A')+fundFlow('3111'),fund('3110')+fund('3110A')+fund('3111')]]}/>
 <p>製表：＿＿＿＿　出納：＿＿＿＿　會計：＿＿＿＿　秘書長或總幹事：＿＿＿＿　團體負責人：＿＿＿＿</p>
 <button onClick={()=>window.print()}>列印年度決算</button></article>
}
