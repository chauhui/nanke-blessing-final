import {readBank} from './Work32'
import {useState} from 'react'
import {codes,group,journalLines,ledger,matchBank,title,validLines,sum,type Line,type Bank} from '@/lib/ledger31'
import {Table,Sheet,DocSheet} from './BookTools'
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
export function Reports({r,org,period}:{r:Result,org?:string,period?:string}){
 const names=Object.keys(r.bal).sort()
 const [k,pick]=useState('1105')
 const selected=names.includes(k)?k:names[0]
 let bal=r.opening[selected]||0
 const movements=r.details.filter(x=>x.account===selected).map(t=>[t.date,t.note,Math.max(0,t.amount),Math.max(0,-t.amount),bal+=t.amount])
 const total=r.details.reduce((a,t)=>a+Math.max(t.amount,0),0)
 return <><Sheet org={org} title="日記帳" period={period}><Table cols={['日期','摘要','科目','借方','貸方']} rows={[...r.details.map(t=>[t.date,t.note,title(t.account),Math.max(t.amount,0),Math.max(-t.amount,0)]),['合計','','',total,total]]}/></Sheet>
 <div className="no-print"><label>總分類帳科目<select aria-label="科目" value={selected} onChange={v=>pick(v.target.value)}>{names.map(n=><option key={n} value={n}>{title(n)}</option>)}</select></label></div>
 <Sheet org={org} title="總分類帳" period={period}><p style={{fontSize:'11pt'}}>科目：{title(selected)}　月初餘額 {(r.opening[selected]||0).toLocaleString()} 元（正數為借餘，負數為貸餘）</p><Table cols={['異動日期','摘要','借','貸','餘額']} rows={[...movements,['期末餘額','','','',bal]]}/></Sheet>
 <Sheet org={org} title="收支餘絀表" period={period} sign><Table cols={['會計項目','金額','小計','總計']} rows={[['收入','','',''],...names.filter(n=>group(n)==='收入').map(n=>['　'+title(n),(r.flow[n]||0)*-1,'','']),['收入合計','','',r.inc],['支出','','',''],...names.filter(n=>group(n)==='支出').map(n=>['　'+title(n),r.flow[n]||0,'','']),['支出合計','','',r.out],['本期餘絀','','',r.inc-r.out]]}/></Sheet>
 <Sheet org={org} title="資產負債表" period={period} sign><Table cols={['類別','會計項目','金額','總計']} rows={[...names.filter(n=>group(n)==='資產').map(n=>['資產','　'+title(n),r.bal[n],'']),['合計','資產總計','',r.assets],...names.filter(n=>group(n)==='負債').map(n=>['負債','　'+title(n),-r.bal[n],'']),['合計','負債總計','',r.liability],...names.filter(n=>!['收入','支出','資產','負債'].includes(group(n))).map(n=>[group(n),'　'+title(n),-r.bal[n],'']),['累計','未結轉餘絀','',r.earned],['合計','負債、基金暨餘絀總計','',r.liability+r.funds+r.earned],['檢核','平衡差額','',r.diff]]}/></Sheet></>
}
type AssetRow={id:string,no:string,code:string,name:string,date:string,unit:string,qty:number,cost:number,depYear:number,depAcc:number,place:string,note:string}
export function Annual({book,run,canEdit}:{book:any,run:(op:string,extra:object)=>void,canEdit:boolean}){
 const nowY=new Date().getFullYear()
 const years:string[]=[...new Set<string>([...book.rows.map((z:any)=>z.date.slice(0,4)),...Object.keys(book.budgets||{}),String(nowY),String(nowY+1)])].sort()
 const [y,setY]=useState<string>(String(nowY))
 const [org,setOrg]=useState<string>(()=>book.org||(typeof window==='undefined'?'':localStorage.getItem('nk-org')||'')||'台南市南科美善福音協會')
 const serverBudget:Record<string,number>=(book.budgets&&book.budgets[y])||{}
 const localBudget=(v:string):Record<string,number>=>{try{return typeof window==='undefined'?{}:JSON.parse(localStorage.getItem('nk-budget-'+v)||'{}')}catch{return{}}}
 const [budget,setBudget]=useState<Record<string,number>>(()=>Object.keys(serverBudget).length?serverBudget:localBudget(y))
 const [assets,setAssets]=useState<AssetRow[]>(()=>Array.isArray(book.assets)?book.assets:[])
 const [profile,setProfile]=useState<any>({taxId:'89063040',address:'台南市善化區小新里小新營56-65號',contact:'吳俊男',authority:'臺南市政府社會局',...(book.profile||{})})
 const [doc,setDoc]=useState<Record<string,string>>(()=>((book.docs||{})[y])||{})
 const r=ledger(book,y+'-12')
 const flow:Record<string,number>={}
 for(const e of book.rows.filter((z:any)=>z.status==='已入帳'&&z.date.startsWith(y)))for(const [k,n] of journalLines(e))flow[k]=(flow[k]||0)+n
 const flowNames=Object.keys(flow).sort()
 const subjectNames=Object.keys(codes).filter(n=>['收入','支出'].includes(group(n))).sort()
 const allNames=[...new Set<string>([...subjectNames,...flowNames,...Object.keys(budget)])].sort()
 const inc=allNames.filter(n=>group(n)==='收入'),out=allNames.filter(n=>group(n)==='支出')
 const amt=(n:string)=>(flow[n]||0)*(group(n)==='收入'?-1:1)
 const tot=(a:string[])=>a.reduce((s,n)=>s+amt(n),0)
 const bud=(n:string)=>budget[n]||0
 const budTot=(a:string[])=>a.reduce((s,n)=>s+bud(n),0)
 const row=(n:string)=>[title(n),amt(n),bud(n),Math.max(amt(n)-bud(n),0),Math.max(bud(n)-amt(n),0)]
 const roc=Number(y)-1911
 const fund=(k:string)=>-(r.bal[k]||0)
 const fundFlow=(k:string)=>-(flow[k]||0)
 const budgetDirty=JSON.stringify(Object.fromEntries(Object.entries(budget).filter(([,v])=>v>0)))!==JSON.stringify(serverBudget)
 const assetsDirty=JSON.stringify(assets)!==JSON.stringify(Array.isArray(book.assets)?book.assets:[])
 const net=(a:AssetRow)=>a.cost-a.depAcc
 const assetNet=assets.reduce((s,a)=>s+net(a),0)
 const editAsset=(i:number,patch:Partial<AssetRow>)=>setAssets(assets.map((a,j)=>j===i?{...a,...patch}:a))
 const profileDirty=JSON.stringify(profile)!==JSON.stringify(book.profile||{})
 const docDirty=JSON.stringify(doc)!==JSON.stringify(((book.docs||{})[y])||{})
 const rocDate=(v?:string)=>v&&/^20\d\d-\d\d-\d\d$/.test(v)?'中華民國'+(Number(v.slice(0,4))-1911)+'年'+Number(v.slice(5,7))+'月'+Number(v.slice(8,10))+'日':'中華民國＿＿年＿＿月＿＿日'
 const prev=ledger(book,String(Number(y)-1)+'-12')
 const cashRows=['1105','1110','1111'].map(k=>{
 let inn=0,outt=0
 for(const e of book.rows.filter((z:any)=>z.status==='已入帳'&&z.date.startsWith(y)))for(const [code,n] of journalLines(e))if(code===k){if(n>0)inn+=n;else outt-=n}
 return [title(k),prev.bal[k]||0,inn,outt,r.bal[k]||0]})
 const checklist:[string,string][]=[
 ['團體名稱與送件資料',org&&profile.chair?'已填':'待填'],
 [roc+'年度收支預算表（決算比較用）',Object.keys(serverBudget).length?'已儲存':'待儲存'],
 [(roc+1)+'年度收支預算表','選年度 '+(Number(y)+1)+' 填列儲存'],
 ['收支決算表／資產負債表／基金收支表',r.diff===0?'已產出，平衡差額 0':'已產出，平衡差額 '+r.diff+' 待核對'],
 ['財產目錄（財產登記簿）',assets.length?'已登錄 '+assets.length+' 筆':'尚未登錄'],
 [roc+'年度工作報告',doc.report?'已填':'待填'],
 [(roc+1)+'年度工作計畫',doc.plan?'已填':'待填'],
 ['會員大會會議紀錄',doc.meetingDate?'已產出（'+doc.meetingDate+'）':'待填大會日期'],
 ['監事會審核意見書',doc.supervisorDate?'已產出':'待填審核日期'],
 ['公文函',doc.letterNo?'已產出（'+doc.letterNo+'）':'待填發文字號'],
 ['現金出納表／附件二決算報告表','已產出'],
 ['12月鎖帳',book.closed&&book.closed.includes(y+'-12')?'已鎖帳':'尚未鎖帳']]
 return <article><div className="no-print"><h2>年度決算與預算（社會局會計報告）</h2>
 <p>依社會團體財務處理辦法第11、12條：會計年度終了後三個月內，連同當年度工作計畫、收支預算表，提經會員大會通過後報主管機關備查；會計報告含收支決算表、資產負債表、財產目錄、基金收支表。預算與財產登記簿存雲端帳本，會計或財務主管可維護。以下報表為正式會計格式，列印時每表一頁，編輯區不列印。</p>
 <label>團體名稱<input value={org} onChange={e=>{setOrg(e.target.value);localStorage.setItem('nk-org',e.target.value)}} onBlur={()=>{if(canEdit&&org.trim()&&org.trim()!==book.org)run('org',{org:org.trim()})}} placeholder="例如社團法人○○協會"/></label>
 <label>年度<select value={y} onChange={e=>{setY(e.target.value);const sv=(book.budgets&&book.budgets[e.target.value])||{};setBudget(Object.keys(sv).length?sv:localBudget(e.target.value));setDoc(((book.docs||{})[e.target.value])||{})}}>{years.map(v=><option key={v} value={v}>民國{Number(v)-1911}年（{v}）</option>)}</select></label></div>
 <div className="no-print"><h3>預算填寫（{roc}年度）</h3><p>逐科填預算數後按儲存，決算表增減比較共用同一份預算。</p>
 {canEdit?<>{allNames.map(n=><label key={n}>{title(n)} 預算數<input type="number" min="0" value={bud(n)||''} onChange={e=>setBudget({...budget,[n]:Math.max(0,Number(e.target.value)||0)})}/></label>)}
 <button disabled={!budgetDirty} onClick={()=>run('budget',{y,values:budget})}>儲存{roc}年度預算{budgetDirty?'（未儲存）':''}</button></>:<p>預算由會計或財務主管維護，本面板僅供查閱。</p>}</div>
 <Sheet org={org} title="收支預算表" period={'中華民國'+roc+'年1月1日至'+roc+'年12月31日'} sign><Table cols={['會計項目','金額','小計','總計']} rows={[['收入','','',''],...inc.map(n=>['　'+title(n),bud(n),'','']),['收入合計','','',budTot(inc)],['支出','','',''],...out.map(n=>['　'+title(n),bud(n),'','']),['支出合計','','',budTot(out)],['預計餘絀','','',budTot(inc)-budTot(out)]]}/></Sheet>
 <Sheet org={org} title="收支決算表" period={'中華民國'+roc+'年1月1日至'+roc+'年12月31日'} sign><Table cols={['會計項目','決算數','預算數','增加','減少']} rows={[['收入','','','',''],...inc.filter(n=>amt(n)||bud(n)).map(row),['收入合計',tot(inc),budTot(inc),'',''],['支出','','','',''],...out.filter(n=>amt(n)||bud(n)).map(row),['支出合計',tot(out),budTot(out),'',''],['本期餘絀',tot(inc)-tot(out),budTot(inc)-budTot(out),'','']]}/></Sheet>
 <Sheet org={org} title="資產負債表" period={'中華民國'+roc+'年12月31日'} sign>{(()=>{const L=[...Object.keys(r.bal).sort().filter(n=>group(n)==='資產').map(n=>['　'+title(n),r.bal[n]]),['資產總計',r.assets]];const R=[...Object.keys(r.bal).sort().filter(n=>group(n)==='負債').map(n=>['　'+title(n),-r.bal[n]]),['負債總計',r.liability],...Object.keys(r.bal).sort().filter(n=>!['收入','支出','資產','負債'].includes(group(n))).map(n=>['　'+title(n),-r.bal[n]]),['未結轉餘絀',r.earned],['負債、基金暨餘絀總計',r.liability+r.funds+r.earned],['平衡差額（檢核）',r.diff]];const rows=Array.from({length:Math.max(L.length,R.length)},(_,i)=>[L[i]?.[0]||'',L[i]?.[1]??'',R[i]?.[0]||'',R[i]?.[1]??'']);return <Table cols={['資產','金額','負債、基金暨餘絀','金額']} rows={rows}/>})()}</Sheet>
 <div className="no-print"><h3>財產登記簿維護</h3><p>逐筆維護：編號不可重複，折舊由會計依耐用年限填列本年與累計數，系統不自動提列。</p>
 {canEdit?<>{assets.map((a,i)=><div className={s.grid} key={a.id}>
 <label>財產編號<input value={a.no} onChange={e=>editAsset(i,{no:e.target.value})}/></label>
 <label>會計科目<input value={a.code} onChange={e=>editAsset(i,{code:e.target.value})}/></label>
 <label>財產名稱<input value={a.name} placeholder="例如冷氣機" onChange={e=>editAsset(i,{name:e.target.value})}/></label>
 <label>購置日期<input type="date" value={a.date} onChange={e=>editAsset(i,{date:e.target.value})}/></label>
 <label>單位<input value={a.unit} onChange={e=>editAsset(i,{unit:e.target.value})}/></label>
 <label>數量<input type="number" min="1" value={a.qty||''} onChange={e=>editAsset(i,{qty:Math.max(0,Number(e.target.value)||0)})}/></label>
 <label>原值<input type="number" min="0" value={a.cost||''} onChange={e=>editAsset(i,{cost:Math.max(0,Number(e.target.value)||0)})}/></label>
 <label>折舊（本年）<input type="number" min="0" value={a.depYear||''} onChange={e=>editAsset(i,{depYear:Math.max(0,Number(e.target.value)||0)})}/></label>
 <label>折舊（累計）<input type="number" min="0" value={a.depAcc||''} onChange={e=>editAsset(i,{depAcc:Math.max(0,Number(e.target.value)||0)})}/></label>
 <label>存放地點<input value={a.place} placeholder="例如會堂" onChange={e=>editAsset(i,{place:e.target.value})}/></label>
 <label>說明<input value={a.note} onChange={e=>editAsset(i,{note:e.target.value})}/></label>
 <button onClick={()=>setAssets(assets.filter((_,j)=>j!==i))}>刪除此筆</button></div>)}
 <button onClick={()=>setAssets([...assets,{id:'a'+Date.now(),no:'P'+String(assets.length+1).padStart(3,'0'),code:'1500',name:'',date:'',unit:'件',qty:1,cost:0,depYear:0,depAcc:0,place:'',note:''}])}>新增財產</button>　<button disabled={!assetsDirty} onClick={()=>run('assets',{assets})}>儲存財產登記簿{assetsDirty?'（未儲存）':''}</button></>:<p>財產登記簿由會計或財務主管維護，本面板僅供查閱。</p>}</div>
 <Sheet org={org} title="財產目錄" period={'中華民國'+roc+'年12月31日'} sign><Table small cols={['財產編號','會計科目','財產名稱','購置日期','單位','數量','原值','折舊（本年）','折舊（累計）','淨值','存放地點','說明']} rows={[...assets.map(a=>[a.no,a.code,a.name,a.date,a.unit,a.qty,a.cost,a.depYear,a.depAcc,net(a),a.place,a.note]),['合計','','','','','',assets.reduce((s,a)=>s+a.cost,0),assets.reduce((s,a)=>s+a.depYear,0),assets.reduce((s,a)=>s+a.depAcc,0),assetNet,'','']]}/>
 <p style={{fontSize:'11pt'}}>財產淨值合計 {assetNet.toLocaleString()} 元；資產負債表固定資產（1500）帳面 {(r.bal['1500']||0).toLocaleString()} 元；差額 {(assetNet-(r.bal['1500']||0)).toLocaleString()} 元{assetNet===(r.bal['1500']||0)?'，兩者一致。':'，請核對登記簿與帳面是否一致。'}</p></Sheet>
 <Sheet org={org} title="基金收支表" period={'中華民國'+roc+'年1月1日至'+roc+'年12月31日'} sign><Table cols={['收入','金額','支出','金額']} rows={[['歷年累存',fund('3110')+fund('3110A')+fund('3111')-fundFlow('3110')-fundFlow('3110A')-fundFlow('3111'),'支付退職金',''],['本年度提撥及孳息',fundFlow('3110')+fundFlow('3110A')+fundFlow('3111'),'支付退休金',''],['','','存入專戶',''],['合計',fund('3110')+fund('3110A')+fund('3111'),'結餘',fund('3110')+fund('3110A')+fund('3111')]]}/><p style={{fontSize:'11pt'}}>3110 基金 {fund('3110').toLocaleString()} 元；3110A 指定基金 {fund('3110A').toLocaleString()} 元；3111 準備基金孳息 {fund('3111').toLocaleString()} 元。動支基金應註明理事會通過屆次。</p></Sheet>
 <div className="no-print"><h3>社會局送件包</h3>
 <p>一次產出送主管機關備查的整套文件：公文函、會員大會會議紀錄、監事會審核意見書、工作報告、工作計畫、現金出納表、附件二簡化決算報告表，連同上方預算表與決算四表。先填團體資料與本年度文件，按儲存後列印送件包，簽章用印後送件。</p>
 {canEdit?<>
 <h4>團體送件資料</h4>
 {([['taxId','統一編號'],['address','會址'],['phone','電話'],['chair','理事長'],['secretary','秘書長或總幹事'],['accountant','會計'],['cashier','出納'],['authority','主管機關'],['contact','承辦人'],['email','電子郵件']] as [string,string][]).map(([k,label])=><label key={k}>{label}<input value={profile[k]||''} placeholder={k==='authority'?'例如臺南市政府社會局':''} onChange={e=>setProfile({...profile,[k]:e.target.value})}/></label>)}
 <button disabled={!profileDirty} onClick={()=>run('profile',{profile})}>儲存團體資料{profileDirty?'（未儲存）':''}</button>
 <h4>{roc}年度文件（工作報告為{roc}年、工作計畫為{roc+1}年）</h4>
 {([['letterNo','發文字號'],['letterDate','發文日期'],['meetingNo','會員大會屆次'],['meetingDate','會員大會日期'],['meetingPlace','會員大會地點'],['membersTotal','應出席會員人數'],['membersPresent','出席會員人數'],['chair','大會主席'],['recorder','會議記錄'],['boardDate','理事會通過日期'],['supervisorDate','監事會審核日期']] as [string,string][]).map(([k,label])=><label key={k}>{label}<input type={k.endsWith('Date')?'date':'text'} value={doc[k]||''} placeholder={k==='letterNo'?'例如南福字第'+(roc+1)+'001號':k==='meetingNo'?'例如第3屆第2次':''} onChange={e=>setDoc({...doc,[k]:e.target.value})}/></label>)}
 <label>監事會審核意見<textarea rows={3} style={{width:'100%'}} value={doc.supervisorOpinion||''} placeholder="例如經審核帳目相符，無異議" onChange={e=>setDoc({...doc,supervisorOpinion:e.target.value})}/></label>
 <label>{roc}年度工作報告<textarea rows={8} style={{width:'100%'}} value={doc.report||''} placeholder={'一、會務\n二、業務活動\n三、財務概況'} onChange={e=>setDoc({...doc,report:e.target.value})}/></label>
 <label>{roc+1}年度工作計畫<textarea rows={8} style={{width:'100%'}} value={doc.plan||''} placeholder={'一、會務\n二、業務活動\n三、經費籌措'} onChange={e=>setDoc({...doc,plan:e.target.value})}/></label>
 <button disabled={!docDirty} onClick={()=>run('docs',{y,doc})}>儲存{roc}年度文件{docDirty?'（未儲存）':''}</button>
 </>:<p>送件資料由會計或財務主管維護，本面板僅供查閱與列印。</p>}
 <h4>送件清單檢核</h4>
 <Table cols={['文件','狀態']} rows={checklist}/></div>
 <DocSheet title={(org||'團體名稱')+'　函'}>
 <p>地址：{profile.address||'＿＿＿＿'}<br/>電話：{profile.phone||'＿＿＿＿'}{profile.email?'　電子郵件：'+profile.email:''}<br/>承辦人：{profile.contact||'＿＿＿＿'}</p>
 <p>受文者：{profile.authority||'臺南市政府社會局'}<br/>發文日期：{rocDate(doc.letterDate)}<br/>發文字號：{doc.letterNo||'＿＿＿＿'}<br/>速別：普通件<br/>密等及解密條件或保密期限：普通<br/>附件：如說明三</p>
 <p>主旨：檢送本會{roc}年度工作報告、會計報告及{roc+1}年度工作計畫、收支預算表各乙份，請備查。</p>
 <p>說明：<br/>一、依據社會團體財務處理辦法第11條規定辦理。<br/>二、本案業經本會{doc.meetingNo||'第○屆第○次'}會員大會於{rocDate(doc.meetingDate)}審議通過{doc.boardDate?'，並經理事會於'+rocDate(doc.boardDate)+'編造':''}{doc.supervisorDate?'、監事會於'+rocDate(doc.supervisorDate)+'審核':''}。<br/>三、附件：{roc}年度工作報告、收支決算表、資產負債表、財產目錄、基金收支表、現金出納表、會員大會會議紀錄、監事會審核意見書，及{roc+1}年度工作計畫、收支預算表。</p>
 <p>正本：{profile.authority||'臺南市政府社會局'}<br/>副本：本會存查</p>
 <p style={{textAlign:'right',marginTop:36}}>理事長　{profile.chair||'＿＿＿＿'}　（簽章）</p>
 </DocSheet>
 <DocSheet org={org} title={(doc.meetingNo||'第○屆第○次')+'會員大會會議紀錄'}>
 <p>時間：{rocDate(doc.meetingDate)}<br/>地點：{doc.meetingPlace||'＿＿＿＿'}<br/>出席：應出席會員{doc.membersTotal||'＿'}人，出席{doc.membersPresent||'＿'}人<br/>主席：{doc.chair||profile.chair||'＿＿＿＿'}　記錄：{doc.recorder||'＿＿＿＿'}</p>
 <p>一、主席致詞（略）<br/>二、報告事項：理事會工作報告、監事會監察報告。<br/>三、討論事項：<br/>（一）審議{roc}年度工作報告。決議：照案通過。<br/>（二）審議{roc}年度經費決算（收支決算表、資產負債表、財產目錄、基金收支表）。決議：照案通過。<br/>（三）審議{roc+1}年度工作計畫。決議：照案通過。<br/>（四）審議{roc+1}年度經費收支預算。決議：照案通過。<br/>四、臨時動議：無。<br/>五、散會。</p>
 <p style={{marginTop:30}}>主席：＿＿＿＿　記錄：＿＿＿＿</p></DocSheet>
 <DocSheet org={org} title="監事會審核意見書">
 <p>本會監事會於{rocDate(doc.supervisorDate)}審核{roc}年度工作報告、收支決算表、資產負債表、財產目錄及基金收支表，審核意見如下：{doc.supervisorOpinion||'經審核帳目相符，無異議。'}</p>
 <p style={{marginTop:36}}>常務監事：＿＿＿＿　監事：＿＿＿＿　監事：＿＿＿＿</p></DocSheet>
 <DocSheet org={org} title={roc+'年度工作報告'}><div style={{whiteSpace:'pre-wrap'}}>{doc.report||'（尚未填寫）'}</div></DocSheet>
 <DocSheet org={org} title={(roc+1)+'年度工作計畫'}><div style={{whiteSpace:'pre-wrap'}}>{doc.plan||'（尚未填寫）'}</div></DocSheet>
 <Sheet org={org} title="現金出納表" period={'中華民國'+roc+'年1月1日至'+roc+'年12月31日'} sign>{(()=>{const open=cashRows.reduce((a,v)=>a+Number(v[1]),0),inn=cashRows.reduce((a,v)=>a+Number(v[2]),0),out=cashRows.reduce((a,v)=>a+Number(v[3]),0),close=cashRows.reduce((a,v)=>a+Number(v[4]),0);return <><Table cols={['收入之部','金額','支出之部','金額']} rows={[['上期結存',open,'本期支出',out],['本期收入',inn,'本期結存',close],['合計',open+inn,'合計',out+close]]}/><p style={{fontSize:'11pt'}}>明細：{cashRows.map(v=>v[0]+' 年初 '+Number(v[1]).toLocaleString()+'、收入 '+Number(v[2]).toLocaleString()+'、支出 '+Number(v[3]).toLocaleString()+'、年末 '+Number(v[4]).toLocaleString()).join('；')}。</p></>})()}</Sheet>
 <Sheet org={org} title="決算報告表（附件二）" period={'中華民國'+roc+'年度'}><p style={{fontSize:'11pt'}}>年度總收入新臺幣300萬元以下適用。</p><Table cols={['項目','金額']} rows={[['總收入',tot(inc)],['總支出',tot(out)],['本期餘絀',tot(inc)-tot(out)],['資產總額（'+roc+'年12月31日）',r.assets]]}/>
 <div style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:14,fontSize:'11pt',marginTop:30}}><span>製表：＿＿＿＿</span><span>會計：{profile.accountant||'＿＿＿＿'}</span><span>秘書長或總幹事：{profile.secretary||'＿＿＿＿'}</span><span>團體負責人：{profile.chair||'＿＿＿＿'}</span></div></Sheet>
 <button onClick={()=>window.print()}>列印社會局送件包</button></article>
}
