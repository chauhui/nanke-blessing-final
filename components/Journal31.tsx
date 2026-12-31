import {readBank} from './Work32'
import {useState} from 'react'
import {codes,group,journalLines,ledger,matchBank,title,validLines,sum,type Line,type Bank} from '@/lib/ledger31'
import {Table,Sheet,DocSheet,type RowCell} from './BookTools'
import s from '@/styles/Books.module.css'
type Result=ReturnType<typeof ledger>
// Standard formats per 114年度報表 (基金收支表/現金出納表/資產負債表/收支餘絀表/收支決算表)
const disp:Record<string,string>={'4102-A':'奉獻捐款收入-十一','4102-B':'奉獻捐款收入-主日','4102-C':'奉獻捐款收入-慈惠關懷','4102-D':'奉獻捐款收入-指定特別','4102-E':'奉獻捐款收入-其他','5400-A':'薪資支出-A','5400-B':'薪資支出-B','5401-A':'薪資支出-B','5506-A':'租金支出-A','5508-A':'文具用品-A','5514-A':'郵電費-A','5522':'保險費','5536':'雜項購置','5536-A':'雜項購置-A','5538-A':'訓練費-A','5538-E':'訓練費-E','5545-A':'勞務費-A','5550-A':'交通費-A','5550-B':'交通費-A.B','5620-A':'其他費用-A','5620-B':'其他費用-B','6120':'捐贈','6570':'提撥基金','7040':'利息收入'}
const itemName=(k:string)=>'　'+(codes[k]&&disp[k]?k+' '+disp[k]:title(k))
type Amt=(k:string)=>number
export function surplusRows(get:Amt,keys:string[]):RowCell[][]{
 const has=(k:string)=>keys.includes(k)
 const grp=(test:(k:string)=>boolean,fixed:string[])=>[...fixed,...keys.filter(k=>test(k)&&!fixed.includes(k)).sort()]
 const donate=grp(k=>k.startsWith('4102-')||k.startsWith('奉獻／'),['4102-A','4102-B','4102-C','4102-D','4102-E'])
 const personnel=grp(k=>/^540[01]-/.test(k),['5400-A','5400-B'])
 const external=grp(k=>k==='6120'||k==='6570',['6120','6570'])
 const office=grp(k=>group(k)==='支出'&&!/^540[01]-/.test(k)&&k!=='6120'&&k!=='6570',['5506-A','5508-A','5514-A','5522','5536-A','5538-A','5538-E','5545-A','5550-A','5550-B','5620-A','5620-B'])
 const otherInc=grp(k=>group(k)==='收入'&&!k.startsWith('4102-')&&!k.startsWith('奉獻／'),['7040'])
 const sum=(a:string[])=>a.reduce((s,k)=>s+get(k),0)
 const dNet=sum(donate),pTot=sum(personnel),oTot=sum(office),cost=pTot+oTot,eTot=sum(external),iTot=sum(otherInc),net=dNet-cost-eTot+iTot
 const pct=(n:number)=>({v:dNet?n/dNet:0,pct:true,a:'right' as const})
 const items=(a:string[]):RowCell[][]=>a.map((k,i)=>[{v:itemName(k),bb:i===a.length-1?'thin' as const:undefined},{v:get(k)||'',bb:i===a.length-1?'thin' as const:undefined},'','',''])
 return [
 ['奉獻捐款收入','','','',''],...items(donate),
 [{v:'奉獻捐款收入淨額',b:true},'','',{v:dNet},''],
 ['','','',{v:dNet?1:0,pct:true,a:'right'},''],
 ['協會經費支出成本','','','',''],['人事費用','','','',''],...items(personnel),
 ['人事費用總額','',pTot,'',''],
 ['經費支出費用','','','',''],...items(office),
 ['經費支出費用小計','',oTot,'',''],
 [{v:'協會人事及經費支出總成本',b:true},'',cost,'',''],
 [{v:'人事及經費支出成本',b:true},'','',{v:cost,b:true},''],
 ['成本率','','',pct(cost),''],
 ['人事及經費支出毛利(或毛損)','','',dNet-cost,''],
 ['毛利率','','',pct(dNet-cost),''],
 ['協會對外及基金費用','','','',''],...items(external),
 [{v:'協會對外及基金費用總額',b:true},'',eTot,{v:eTot,b:true},''],
 ['費用率','','',pct(eTot),''],
 [{v:'含協會對外及基金費用利益(或損失)',b:true},'','',dNet-cost-eTot,''],
 ['含協會對外及基金費用利益率','','',pct(dNet-cost-eTot),''],
 ['協會對外收益','','','',''],...items(otherInc),
 [{v:'協會對外收益總額',b:true},'','',{v:iTot,b:true},''],
 [{v:'本期餘絀',b:true,bt:true,bb:'double'},{v:'',bt:true,bb:'double'},{v:'',bt:true,bb:'double'},{v:net,b:true,bt:true,bb:'double'},{v:'',bt:true,bb:'double'}],
 ['純益率','','',pct(net),'']]}
export function balanceRows(bal:Record<string,number>,earned:number,periodNet:number):RowCell[][]{
 const v=(k:string)=>bal[k]||0
 const known=['1105','1110','1111','1210','1265','1500','2100','2145','2990','3110','3110A','3111','3533']
 const extraA=Object.keys(bal).filter(k=>group(k)==='資產'&&!known.includes(k)).sort()
 const extraL=Object.keys(bal).filter(k=>group(k)==='負債'&&!known.includes(k)).sort()
 const extraF=Object.keys(bal).filter(k=>group(k)==='基金及淨值'&&!known.includes(k)).sort()
 const assets=Object.keys(bal).filter(k=>group(k)==='資產').reduce((s,k)=>s+v(k),0)
 const liab=Object.keys(bal).filter(k=>group(k)==='負債').reduce((s,k)=>s-v(k),0)
 const funds=Object.keys(bal).filter(k=>group(k)==='基金及淨值'&&k!=='3533').reduce((s,k)=>s-v(k),0)
 const curA=v('1105')+v('1110')+v('1111')+v('1210')+v('1265')+extraA.reduce((s,k)=>s+v(k),0)
 const curL=-v('2100')-v('2145')+extraL.reduce((s,k)=>s-v(k),0)
 const cat=(label:string,n:number):RowCell[]=>[{v:label,a:'center'},n]
 const item=(label:string,n:number|''):RowCell[]=>[label,n]
 const L:RowCell[][]=[cat('流動資產',curA),item('零用金',v('1105')||''),item('銀行存款-一般存款',v('1110')||''),item('銀行存款-建堂基金',v('1111')||''),item('應收收益',v('1210')||''),...extraA.map(k=>item(title(k),v(k))),item('暫付款',v('1265')||''),item('預付費用',''),
 cat('固定資產',v('1500')),item('土地',''),item('房屋及設備',''),item('事務機械設備',''),item('儀器設備',''),item('交通運輸設備',''),item('雜費設備',''),
 cat('其他資產',0),item('存出保證金',''),item('雜項資產',''),
 [{v:'合計',a:'center'},assets]]
 const R:RowCell[][]=[cat('流動負債',curL),item('短期借款',''),item('應付帳款',-v('2100')||''),item('應付費用',''),item('其他應付款',''),item('暫收款',-v('2145')||''),...extraL.map(k=>item(title(k),-v(k))),
 cat('固定負債',0),item('長期借款',0),
 cat('其他負債',-v('2990')),item('代收稅款',-v('2990')||''),
 ['基金',{v:-v('3110'),b:true}],item('指定基金',-v('3110A')||''),[{v:'準備基金-孳息',a:'center'},-v('3111')],...extraF.map(k=>item(title(k),-v(k))),item('基金總額',funds),
 [{v:'餘絀',a:'center'},''],item('累計餘絀',earned-periodNet),item('本期餘絀',periodNet),['餘絀總額',{v:earned,b:true}],
 [{v:'合計',a:'center'},liab+funds+earned]]
 return Array.from({length:Math.max(L.length,R.length)},(_,i)=>[...(L[i]||['','']),...(R[i]||['',''])])}
export function settlementRows(get:Amt,bud:Amt,keys:string[]):RowCell[][]{
 const S=(a:string[],f:Amt)=>a.reduce((s,k)=>s+f(k),0)
 const donate=keys.filter(k=>k.startsWith('4102-')||k.startsWith('奉獻／'))
 const otherInc=keys.filter(k=>group(k)==='收入'&&k!=='7040'&&!donate.includes(k))
 const mapped=new Set(['5400-A','5400-B','5401-A','5545-A','5508-A','5514-A','5536','5536-A','5506-A','5620-B','5538-A','5538-E','5620-A','5550-A','5550-B','5522','6120','6570'])
 const extra=keys.filter(k=>group(k)==='支出'&&!mapped.has(k)).sort()
 const row=(kuan:string,xiang:string,mu:string,name:string,a:string[],note=''):RowCell[]=>{
  const x=S(a,get),y=S(a,bud)
  return [kuan,xiang,mu,name,x,y,Math.max(x-y,0),Math.max(y-x,0),note]}
 const incKeys=keys.filter(k=>group(k)==='收入'),outKeys=keys.filter(k=>group(k)==='支出')
 const inc=S(incKeys,get),incB=S(incKeys,bud),out=S(outKeys,get),outB=S(outKeys,bud)
 return [
 row('1','','','本會經費收入',incKeys),
 row('','1','','個人入會費',[],'個人奉獻捐款取代會費'),
 row('','2','','奉獻捐款常年會費',[],'個人奉獻捐款取代常年會費'),
 row('','3','','團體入會費',[]),
 row('','4','','團體常年會費',[]),
 row('','5','','奉獻捐款',donate,'個人會員奉獻捐款國內福音會務推展'),
 row('','6','','政府補助收入',[]),
 row('','7','','利息收入',['7040']),
 row('','8','','其他收入',otherInc),
 row('2','','','本會經費支出',outKeys),
 row('','1','','人事費',['5400-A','5400-B','5401-A','5545-A']),
 row('','','1','薪資支出',['5400-A']),
 row('','','2','兼職人員車馬費',['5400-B','5401-A']),
 row('','','3','其他人事費-勞務費',['5545-A']),
 row('','2','','辦公費',['5508-A','5514-A','5536','5536-A']),
 row('','','1','文具.印刷費',['5508-A']),
 row('','','2','書報雜誌',[]),
 row('','','3','郵電費',['5514-A']),
 row('','','4','大樓管理費',[]),
 row('','','5','雜項購置',['5536','5536-A']),
 row('','','6','其他辦公費',[]),
 row('','3','','業務費',['5506-A','5620-B','5538-A','5538-E','5620-A','5550-A','5550-B','5522']),
 row('','','1','租金支出',['5506-A']),
 row('','','2','業務推展費',['5620-B']),
 row('','','3','訓練費',['5538-A','5538-E']),
 row('','','4','聯誼活動費',['5620-A']),
 row('','','5','交通車馬費',['5550-A','5550-B']),
 row('','','6','會刊(訊)編印費',[]),
 row('','','7','其他業務費',['5522']),
 row('','','8','獎學金',[]),
 row('','4','','購置費',[]),
 row('','5','','捐助費',['6120']),
 row('','6','','雜費支出',extra),
 ...extra.map((k,i)=>row('','',String(i+1),title(k),[k])),
 row('','7','','預備金',[]),
 row('','8','','提撥基金',['6570'],'依收入總額提列20%以下做為準備基金'),
 [{v:'合計',a:'center'},'','','本期結餘',inc-out,incB-outB,Math.max((inc-out)-(incB-outB),0),Math.max((incB-outB)-(inc-out),0),'']]}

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
 const flowKeys=Object.keys(r.flow).filter(n=>['收入','支出'].includes(group(n)))
 const get=(n:string)=>(r.flow[n]||0)*(group(n)==='收入'?-1:1)
 return <><Sheet org={org} title="日記帳" period={period}><Table grid money="acct" fontPt={11} widths={['14%','34%','26%','13%','13%']} cols={['日期','摘要','科目','借方','貸方']} rows={[...r.details.map(t=>[t.date,t.note,title(t.account),Math.max(t.amount,0),Math.max(-t.amount,0)]),[{v:'合計',a:'center'},'','',total,total]]}/></Sheet>
 <div className="no-print"><label>總分類帳科目<select aria-label="科目" value={selected} onChange={v=>pick(v.target.value)}>{names.map(n=><option key={n} value={n}>{title(n)}</option>)}</select></label></div>
 <Sheet org={org} title="總分類帳" period={period}><p style={{fontSize:'11pt'}}>科目：{title(selected)}　月初餘額 {(r.opening[selected]||0).toLocaleString()} 元（正數為借餘，負數為貸餘）</p><Table grid money="acct" fontPt={11} widths={['16%','40%','15%','15%','14%']} cols={['異動日期','摘要','借','貸','餘額']} rows={[...movements,[{v:'期末餘額',a:'center'},'','','',bal]]}/></Sheet>
 <Sheet org={org} title="收支餘絀表" period={period} sign variant="surplus"><Table money="acct" fontPt={9} widths={['40%','15%','15%','15%','15%']} cols={['會計項目','金額','小計','總計','同業標準率']} rows={surplusRows(get,flowKeys)}/></Sheet>
 <Sheet org={org} title="資產負債表" period={period} sign><Table grid money="dollar" widths={['29%','21%','29%','21%']} cols={['資產','金額','負債、基金暨餘絀','金額']} head={[[{label:'資產',span:2},{label:'負債     基金      暨      餘絀',span:2}],[{label:'科目'},{label:'金額'},{label:'科目'},{label:'金額'}]]} rows={balanceRows(r.bal,r.earned,r.inc-r.out)}/></Sheet></>
}
type AssetRow={id:string,no:string,code:string,name:string,date:string,unit:string,qty:number,cost:number,depYear:number,depAcc:number,place:string,note:string}
export function Annual({book,run,canEdit}:{book:any,run:(op:string,extra:object)=>void,canEdit:boolean}){
 const nowY=new Date().getFullYear()
 const years:string[]=[...new Set<string>([...book.rows.map((z:any)=>z.date.slice(0,4)),...Object.keys(book.budgets||{}),String(nowY),String(nowY+1)])].sort()
 const [y,setY]=useState<string>(String(new Date().getMonth()<3?nowY-1:nowY))
 const [org,setOrg]=useState<string>(()=>book.org||(typeof window==='undefined'?'':localStorage.getItem('nk-org')||'')||'台南市南科美善福音協會')
 const serverBudget:Record<string,number>=(book.budgets&&book.budgets[y])||{}
 const serverBudgetNext:Record<string,number>=(book.budgets&&book.budgets[String(Number(y)+1)])||{}
 const localBudget=(v:string):Record<string,number>=>{try{return typeof window==='undefined'?{}:JSON.parse(localStorage.getItem('nk-budget-'+v)||'{}')}catch{return{}}}
 const [budget,setBudget]=useState<Record<string,number>>(()=>Object.keys(serverBudget).length?serverBudget:localBudget(y))
 const [budgetNext,setBudgetNext]=useState<Record<string,number>>(()=>Object.keys(serverBudgetNext).length?serverBudgetNext:localBudget(String(Number(y)+1)))
 const [assets,setAssets]=useState<AssetRow[]>(()=>Array.isArray(book.assets)?book.assets:[])
 const [profile,setProfile]=useState<any>({taxId:'89063040',address:'台南市善化區小新里小新營56-65號',contact:'吳俊男',authority:'臺南市政府社會局',...(book.profile||{})})
 const [doc,setDoc]=useState<Record<string,string>>(()=>((book.docs||{})[y])||{})
 const r=ledger(book,y+'-12')
 const flow:Record<string,number>={}
 for(const e of book.rows.filter((z:any)=>z.status==='已入帳'&&z.date.startsWith(y)))for(const [k,n] of journalLines(e))flow[k]=(flow[k]||0)+n
 const flowNames=Object.keys(flow).sort()
 const subjectNames=Object.keys(codes).filter(n=>['收入','支出'].includes(group(n))).sort()
 const allNames=[...new Set<string>([...subjectNames,...flowNames,...Object.keys(budget),...Object.keys(budgetNext)])].sort()
 const inc=allNames.filter(n=>group(n)==='收入'),out=allNames.filter(n=>group(n)==='支出')
 const amt=(n:string)=>(flow[n]||0)*(group(n)==='收入'?-1:1)
 const tot=(a:string[])=>a.reduce((s,n)=>s+amt(n),0)
 const bud=(n:string)=>budget[n]||0
 const budNext=(n:string)=>budgetNext[n]||0
 const roc=Number(y)-1911
 const fund=(k:string)=>-(r.bal[k]||0)
 const fundFlow=(k:string)=>-(flow[k]||0)
 const budgetNextDirty=JSON.stringify(Object.fromEntries(Object.entries(budgetNext).filter(([,v])=>v>0)))!==JSON.stringify(serverBudgetNext)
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
 [(roc+1)+'年度收支預算表',Object.keys(serverBudgetNext).length?'已儲存':'待儲存'],
 ['收支決算表／資產負債表／基金收支表',r.diff===0?'已產出，平衡差額 0':'已產出，平衡差額 '+r.diff+' 待核對'],
 ['財產目錄（財產登記簿）',assets.length?'已登錄 '+assets.length+' 筆':'尚未登錄'],
 [roc+'年度工作報告',doc.report?'已填':'待填'],
 [(roc+1)+'年度工作計畫',doc.plan?'已填':'待填'],
 ['會員大會會議紀錄',doc.meetingDate?'已產出（'+doc.meetingDate+'）':'待填大會日期'],
 ['監事會審核意見書',doc.supervisorDate?'已產出':'待填審核日期'],
 ['公文函',doc.letterNo?'已產出（'+doc.letterNo+'）':'待填發文字號'],
 ['現金出納表／附件二決算報告表',tot(inc)>3000000?'現金出納表已產出；總收入逾300萬元，附件二不適用，須用附件一四表':'已產出'],
 ['12月鎖帳',book.closed&&book.closed.includes(y+'-12')?'已鎖帳':'尚未鎖帳']]
 return <article><div className="no-print"><h2>年度決算與預算（社會局會計報告）</h2>
 <p>依社會團體財務處理辦法第11、12條：會計年度終了後三個月內，連同當年度工作計畫、收支預算表，提經會員大會通過後報主管機關備查；會計報告含收支決算表、資產負債表、財產目錄、基金收支表。預算與財產登記簿存雲端帳本，會計或財務主管可維護。以下報表為正式會計格式，列印時每表一頁，編輯區不列印。</p>
 <label>團體名稱<input value={org} onChange={e=>{setOrg(e.target.value);localStorage.setItem('nk-org',e.target.value)}} onBlur={()=>{if(canEdit&&org.trim()&&org.trim()!==book.org)run('org',{org:org.trim()})}} placeholder="例如社團法人○○協會"/></label>
 <label>年度<select value={y} onChange={e=>{setY(e.target.value);const sv=(book.budgets&&book.budgets[e.target.value])||{};setBudget(Object.keys(sv).length?sv:localBudget(e.target.value));const sv2=(book.budgets&&book.budgets[String(Number(e.target.value)+1)])||{};setBudgetNext(Object.keys(sv2).length?sv2:localBudget(String(Number(e.target.value)+1)));setDoc(((book.docs||{})[e.target.value])||{})}}>{years.map(v=><option key={v} value={v}>民國{Number(v)-1911}年（{v}）</option>)}</select></label></div>
 <div className="no-print" style={{background:'#f3efe5',border:'1px solid #dfd9cd',borderRadius:12,padding:16,margin:'14px 0'}}><h3>填寫區：{roc+1}年度收支預算（送件預算表）</h3><p>預算表是下一年度的：{roc}年度決算送件時，附{roc+1}年度工作計畫與收支預算表。逐科填{roc+1}年度預算數後按儲存，下方預算表即時更新。{canEdit?'':'目前面板僅供查閱，欄位停用；請切換會計或財務主管面板填寫。'}</p>
 <fieldset disabled={!canEdit} style={{border:'none',padding:0,margin:0}}>{allNames.map(n=><label key={n}>{title(n)} 預算數<input type="number" min="0" value={budNext(n)||''} onChange={e=>setBudgetNext({...budgetNext,[n]:Math.max(0,Number(e.target.value)||0)})}/></label>)}
 <button disabled={!budgetNextDirty} onClick={()=>run('budget',{y:String(Number(y)+1),values:budgetNext})}>儲存{roc+1}年度預算{budgetNextDirty?'（未儲存）':''}</button></fieldset></div>
 <Sheet org={org} title="收支預算表" period={(roc+1)+'年1月1日 至 '+(roc+1)+'年12月31日'} sign variant="surplus"><Table money="acct" fontPt={9} widths={['40%','15%','15%','15%','15%']} cols={['會計項目','金額','小計','總計','同業標準率']} rows={surplusRows(budNext,allNames)}/></Sheet>
 <details className="no-print" style={{background:'#f3efe5',border:'1px solid #dfd9cd',borderRadius:12,padding:16,margin:'14px 0'}}><summary>填寫區：{roc}年度預算（決算表比較欄用）</summary><p>收支決算表的「預算」欄是{roc}年度當年預算，與上方{roc+1}年度預算表分開儲存。{canEdit?'':'目前面板僅供查閱，欄位停用。'}</p>
 <fieldset disabled={!canEdit} style={{border:'none',padding:0,margin:0}}>{allNames.map(n=><label key={n}>{title(n)} 預算數<input type="number" min="0" value={bud(n)||''} onChange={e=>setBudget({...budget,[n]:Math.max(0,Number(e.target.value)||0)})}/></label>)}
 <button disabled={!budgetDirty} onClick={()=>run('budget',{y,values:budget})}>儲存{roc}年度預算{budgetDirty?'（未儲存）':''}</button></fieldset></details>
 <Sheet org={org} title="收支決算表" period={'中華民國'+roc+'年1月1日至'+roc+'年12月31日'} sign variant="settlement"><Table grid money="dollar" widths={['4%','4%','4%','19%','13%','13%','12%','12%','19%']} cols={['款','項','目','名稱','決算','預算','增加','減少','說明']} head={[[{label:'科目',span:4},{label:'決算',rowSpan:2},{label:'預算',rowSpan:2},{label:'本年度決算與預算比較數',span:2},{label:'說明',rowSpan:2}],[{label:'款'},{label:'項'},{label:'目'},{label:'名稱'},{label:'增加'},{label:'減少'}]]} rows={settlementRows(amt,bud,allNames)}/></Sheet>
 <Sheet org={org} title="資產負債表" period={'中華民國'+roc+'年1月1日至'+roc+'年12月31日'} sign><Table grid money="dollar" widths={['29%','21%','29%','21%']} cols={['資產','金額','負債、基金暨餘絀','金額']} head={[[{label:'資產',span:2},{label:'負債     基金      暨      餘絀',span:2}],[{label:'科目'},{label:'金額'},{label:'科目'},{label:'金額'}]]} rows={balanceRows(r.bal,r.earned,tot(inc)-tot(out))}/></Sheet>
 <Sheet org={org} title="收支餘絀表" period={roc+'年1月1日 至 '+roc+'年12月31日'} sign variant="surplus"><Table money="acct" fontPt={9} widths={['40%','15%','15%','15%','15%']} cols={['會計項目','金額','小計','總計','同業標準率']} rows={surplusRows(amt,allNames)}/></Sheet>
 <div className="no-print" style={{background:'#f3efe5',border:'1px solid #dfd9cd',borderRadius:12,padding:16,margin:'14px 0'}}><h3>填寫區：財產登記簿維護</h3><p>逐筆維護：編號不可重複，折舊由會計依耐用年限填列本年與累計數，系統不自動提列。{canEdit?'':'目前面板僅供查閱，欄位停用；請切換會計或財務主管面板填寫。'}</p>
 <fieldset disabled={!canEdit} style={{border:'none',padding:0,margin:0}}>{assets.map((a,i)=><div className={s.grid} key={a.id}>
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
 <button onClick={()=>setAssets([...assets,{id:'a'+Date.now(),no:'P'+String(assets.length+1).padStart(3,'0'),code:'1500',name:'',date:'',unit:'件',qty:1,cost:0,depYear:0,depAcc:0,place:'',note:''}])}>新增財產</button>　<button disabled={!assetsDirty} onClick={()=>run('assets',{assets})}>儲存財產登記簿{assetsDirty?'（未儲存）':''}</button></fieldset></div>
 <Sheet org={org} title="財產目錄" period={'中華民國'+roc+'年12月31日'} sign><Table grid money="acct" fontPt={10} cols={['財產編號','會計科目','財產名稱','購置日期','單位','數量','原值','折舊（本年）','折舊（累計）','淨值','存放地點','說明']} rows={[...assets.map(a=>[a.no,a.code,a.name,a.date,a.unit,a.qty,a.cost,a.depYear,a.depAcc,net(a),a.place,a.note]),['合計','','','','','',assets.reduce((s,a)=>s+a.cost,0),assets.reduce((s,a)=>s+a.depYear,0),assets.reduce((s,a)=>s+a.depAcc,0),assetNet,'','']]}/>
 <p style={{fontSize:'11pt'}}>財產淨值合計 {assetNet.toLocaleString()} 元；資產負債表固定資產（1500）帳面 {(r.bal['1500']||0).toLocaleString()} 元；差額 {(assetNet-(r.bal['1500']||0)).toLocaleString()} 元{assetNet===(r.bal['1500']||0)?'，兩者一致。':'，請核對登記簿與帳面是否一致。'}</p></Sheet>
 <Sheet org={org} title="基金收支表" period={'中華民國'+roc+'年1月1日至'+roc+'年12月31日'} sign><Table grid money="acct" widths={['29%','21%','29%','21%']} cols={['收入','金額','支出','金額']} head={[[{label:'',span:2},{label:'支出',span:2}],[{label:'科目名稱'},{label:'金額'},{label:'科目名稱'},{label:'金額'}]]} rows={[['準備基金',fund('3110')+fund('3110A'),'準備基金',''],['　歷年累存',fund('3110')+fund('3110A')+fund('3111')-fundFlow('3110')-fundFlow('3110A')-fundFlow('3111'),'支付退職金',''],['　本年度利息收入',fundFlow('3111'),'支付退休金',''],['　本年度其他收入','','',''],['　本年度提撥',fundFlow('3110')+fundFlow('3110A')||'',{v:'存入專戶',span:2,a:'right'}],['','','結餘',{v:fund('3110')+fund('3110A')+fund('3111'),b:true}]]}/><p style={{fontSize:'12pt'}}>說明：結餘 {fund('3110')+fund('3110A')+fund('3111')=== (r.bal['1111']||0)?'與銀行存款-建堂基金相符':'與銀行存款-建堂基金 '+(r.bal['1111']||0).toLocaleString()+' 元不一致，請核對'}；3110 基金 {fund('3110').toLocaleString()} 元、3110A 指定基金 {fund('3110A').toLocaleString()} 元、3111 準備基金孳息 {fund('3111').toLocaleString()} 元。動支基金應註明理事會通過屆次。</p></Sheet>
 <div className="no-print" style={{background:'#f3efe5',border:'1px solid #dfd9cd',borderRadius:12,padding:16,margin:'14px 0'}}><h3>填寫區：社會局送件包</h3>
 <p>一次產出送主管機關備查的整套文件：公文函、會員大會會議紀錄、監事會審核意見書、工作報告、工作計畫、現金出納表、附件二簡化決算報告表，連同上方預算表與決算四表。先填團體資料與本年度文件，按儲存後列印送件包，簽章用印後送件。{canEdit?'':'目前面板僅供查閱與列印，欄位停用；請切換會計或財務主管面板填寫。'}</p>
 <fieldset disabled={!canEdit} style={{border:'none',padding:0,margin:0}}>
 <h4>團體送件資料</h4>
 {([['taxId','統一編號'],['address','會址'],['phone','電話'],['chair','理事長'],['secretary','秘書長或總幹事'],['accountant','會計'],['cashier','出納'],['authority','主管機關'],['contact','承辦人'],['email','電子郵件']] as [string,string][]).map(([k,label])=><label key={k}>{label}<input value={profile[k]||''} placeholder={k==='authority'?'例如臺南市政府社會局':''} onChange={e=>setProfile({...profile,[k]:e.target.value})}/></label>)}
 <button disabled={!profileDirty} onClick={()=>run('profile',{profile})}>儲存團體資料{profileDirty?'（未儲存）':''}</button>
 <h4>{roc}年度文件（工作報告為{roc}年、工作計畫為{roc+1}年）</h4>
 {([['letterNo','發文字號'],['letterDate','發文日期'],['meetingNo','會員大會屆次'],['meetingDate','會員大會日期'],['meetingPlace','會員大會地點'],['membersTotal','應出席會員人數'],['membersPresent','出席會員人數'],['chair','大會主席'],['recorder','會議記錄'],['boardDate','理事會通過日期'],['supervisorDate','監事會審核日期']] as [string,string][]).map(([k,label])=><label key={k}>{label}<input type={k.endsWith('Date')?'date':'text'} value={doc[k]||''} placeholder={k==='letterNo'?'例如南福字第'+(roc+1)+'001號':k==='meetingNo'?'例如第3屆第2次':''} onChange={e=>setDoc({...doc,[k]:e.target.value})}/></label>)}
 <label>監事會審核意見<textarea rows={3} style={{width:'100%'}} value={doc.supervisorOpinion||''} placeholder="例如經審核帳目相符，無異議" onChange={e=>setDoc({...doc,supervisorOpinion:e.target.value})}/></label>
 <label>{roc}年度工作報告<textarea rows={8} style={{width:'100%'}} value={doc.report||''} placeholder={'一、會務\n二、業務活動\n三、財務概況'} onChange={e=>setDoc({...doc,report:e.target.value})}/></label>
 <label>{roc+1}年度工作計畫<textarea rows={8} style={{width:'100%'}} value={doc.plan||''} placeholder={'一、會務\n二、業務活動\n三、經費籌措'} onChange={e=>setDoc({...doc,plan:e.target.value})}/></label>
 <button disabled={!docDirty} onClick={()=>run('docs',{y,doc})}>儲存{roc}年度文件{docDirty?'（未儲存）':''}</button>
 </fieldset>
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
 <Sheet org={org} title="現金出納表" period={'中華民國'+roc+'年1月1日至'+roc+'年12月31日'} sign><Table grid money="acct" widths={['29%','21%','29%','21%']} cols={['收入之部','金額','支出之部','金額']} head={[[{label:'收入之部',span:2},{label:'支出之部',span:2}],[{label:'科目名稱'},{label:'金額'},{label:'科目名稱'},{label:'金額'}]]} rows={[[{v:'上期結存',a:'center'},'',{v:'本期支出',a:'center'},tot(out)],[{v:'本期收入',a:'center'},tot(inc),{v:'本期結存',a:'center'},{v:tot(inc)-tot(out),b:true}],[{v:'合計',a:'center'},tot(inc),{v:'合計',a:'center'},tot(inc)]]}/>
 <p style={{fontSize:'14pt',margin:'18px 0 4px'}}>說明:</p>
 <Table money="acct" fontPt={11} widths={['29%','21%','29%','21%']} cols={['本期收入','金額','本期支出','金額']} rows={(()=>{const d=inc.filter(n=>n.startsWith('4102-')||n.startsWith('奉獻／')),oi=inc.filter(n=>!d.includes(n));const L:[string,number|string][]=[['1.奉獻捐款收入',d.reduce((s,n)=>s+amt(n),0)],...oi.map(n=>[title(n),amt(n)] as [string,number]),['合計',tot(inc)]];const R:[string,number|string][]=[['1.人事費用',['5400-A','5400-B','5401-A'].reduce((s,n)=>s+amt(n),0)],['2.經費支出',''],...out.filter(n=>!['5400-A','5400-B','5401-A','6120','6570'].includes(n)).map(n=>['　'+title(n),amt(n)] as [string,number]),['3.捐贈支出',amt('6120')],['4.提撥基金',amt('6570')],['合計',tot(out)]];return Array.from({length:Math.max(L.length,R.length)},(_,i)=>[L[i]?.[0]||'',L[i]?.[1]??'',R[i]?.[0]||'',R[i]?.[1]??''])})()}/>
 <p style={{fontSize:'11pt'}}>*現金餘額不含基金；銀行帳戶明細：{cashRows.map(v=>v[0]+' 年初 '+Number(v[1]).toLocaleString()+'、收入 '+Number(v[2]).toLocaleString()+'、支出 '+Number(v[3]).toLocaleString()+'、年末 '+Number(v[4]).toLocaleString()).join('；')}。</p></Sheet>
 <Sheet org={org} title="決算報告表（附件二）" period={'中華民國'+roc+'年度'}><p style={{fontSize:'11pt'}}>{tot(inc)>3000000?'本年度總收入逾300萬元，附件二不適用，請改用附件一收支決算表、資產負債表、財產目錄、基金收支表送件，本表僅供內部核對。':'年度總收入新臺幣300萬元以下適用。'}</p><Table grid money="dollar" widths={['60%','40%']} cols={['項目','金額']} rows={[['總收入',tot(inc)],['總支出',tot(out)],['本期餘絀',tot(inc)-tot(out)],['資產總額（'+roc+'年12月31日）',r.assets]]}/>
 <div style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:14,fontSize:'11pt',marginTop:30}}><span>製表：＿＿＿＿</span><span>會計：{profile.accountant||'＿＿＿＿'}</span><span>秘書長或總幹事：{profile.secretary||'＿＿＿＿'}</span><span>團體負責人：{profile.chair||'＿＿＿＿'}</span></div></Sheet>
 <button onClick={()=>window.print()}>列印社會局送件包</button></article>
}
