import {summary,options,display,unknown} from './accounts34'
import {details,extra,isSplit,type Info,type Work} from './work32'
import {ledger,matchBank,validLines,sum,type Line,type Bank} from './ledger31'
export const types=['奉獻','收入','支出','請款','轉帳']
export const wallets=['現金','銀行','建堂專戶']
export const roles=['出納','會計','管理員']
export type Entry=Info & {serial?:string,account?:string,corrections?:string[],items?:Line[],id:string,date:string,type:string,via:string,amount:number,note:string,category:string,status:string,reason:string}
export type Asset={id:string,no:string,code:string,name:string,date:string,unit:string,qty:number,cost:number,depYear:number,depAcc:number,place:string,note:string}
export type Book=Work & {initial?:Line[],since?:string,proof?:Record<string,string[]>,rows:Entry[],opening:number[],checks:Record<string,{bank:number,cash:number}>,closed:string[],events:string[],org?:string,budgets?:Record<string,Record<string,number>>,assets?:Asset[],profile?:Record<string,string>,docs?:Record<string,Record<string,string>>}
export const blank=():Book=>({rows:[],opening:[0,0],checks:{},closed:[],events:[]})
export const report=ledger
function check(ok:unknown,msg:string):asserts ok{if(!ok)throw Error(msg)}
const money=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=999999999
const valid=(m:string)=>typeof m==='string'&&/^20\d\d-(0[1-9]|1[012])$/.test(m)
const clean=(s:unknown,n:number)=>typeof s==='string'&&s.trim().length<=n?s.trim():''
export function update(b:Book,role:string,x:{initial?:Line[],normal?:Bank[],special?:Bank[],confirmed?:boolean,classification?:string,op:string,m:string,entry:Entry,id:string,reason:string,cash:number,bank:number,y?:string,values?:Record<string,number>,assets?:Asset[],org?:string,profile?:Record<string,string>,doc?:Record<string,string>},id:string,actor:string){
 check(actor,"請重新登入")
 const admin=role==='管理員',pay=admin||role==='出納',audit=admin||role==='會計'
 const {op,m}=x,find=b.rows.find(r=>r.id===x.id)
 const last=b.closed.at(-1)||''
 if(op==='askOpen'||op==='reopen'){
 check(valid(m)&&m===last&&audit,'只能申請重開最後鎖定月份。')
 if(op==='askOpen'){
 check(clean(x.reason,100),'請填寫原因。');b.reopen={m,by:actor,why:clean(x.reason,100)}
 }else{
 check(admin&&b.reopen?.m===m&&b.reopen.by!==actor,'須由另一名財務主管核准。')
 b.closed.pop();delete b.reopen
 for(const k in b.checks)if(k>=m){delete b.checks[k];if(b.proof)delete b.proof[k]}
 }
 const text=m+(op==='askOpen'?' 反結帳申請 '+b.reopen?.why:' 主管核准反結帳')
 b.events.unshift(new Date().toISOString()+' '+text);return text
 }
 if(op==='budget'||op==='assets'||op==='org'||op==='profile'||op==='docs'){
 check(audit,'限會計或財務主管維護預算與財產登記簿。')
 let text=''
 if(op==='org'){const org=clean(x.org,60);check(org,'請填團體名稱。');b.org=org;text='設定團體名稱 '+org}
 else if(op==='budget'){
 check(typeof x.y==='string'&&/^20\d\d$/.test(x.y)&&x.values&&typeof x.values==='object'&&!Array.isArray(x.values),'請確認預算年度。')
 const entries=Object.entries(x.values!)
 check(entries.length<=200&&entries.every(([k,v])=>k.length<=30&&money(v)),'預算數須為非負整數。')
 b.budgets??={};b.budgets[x.y!]=Object.fromEntries(entries.filter(([,v])=>v>0));text='儲存 '+x.y+' 年度收支預算'
 }else if(op==='profile'){
 check(x.profile&&typeof x.profile==='object'&&!Array.isArray(x.profile),'請確認團體資料。')
 const keys=['taxId','address','phone','chair','secretary','accountant','cashier','authority','contact','email']
 b.profile=Object.fromEntries(keys.map(k=>[k,clean(x.profile![k],80)]));text='儲存團體送件資料'
 }else if(op==='docs'){
 check(typeof x.y==='string'&&/^20\d\d$/.test(x.y)&&x.doc&&typeof x.doc==='object'&&!Array.isArray(x.doc),'請確認文件年度。')
 const keys=['meetingNo','meetingDate','meetingPlace','membersTotal','membersPresent','chair','recorder','boardDate','supervisorDate','supervisorOpinion','report','plan','letterNo','letterDate']
 b.docs??={};b.docs[x.y!]=Object.fromEntries(keys.map(k=>[k,clean(x.doc![k],k==='report'||k==='plan'?8000:500)]));text='儲存 '+x.y+' 年度送件文件'
 }else{
 check(Array.isArray(x.assets)&&x.assets.length<=500,'財產筆數過多。')
 const seen=new Set<string>()
 b.assets=x.assets!.map(a=>{
 const no=clean(a?.no,20),name=clean(a?.name,60)
 check(no&&name&&!seen.has(no),'財產編號不可重複，名稱必填。');seen.add(no)
 check(!a.date||/^20\d\d-\d\d-\d\d$/.test(a.date),'購置日期格式不正確。')
 check(Number.isSafeInteger(a.qty)&&a.qty>0&&money(a.cost)&&money(a.depYear)&&money(a.depAcc)&&a.depAcc<=a.cost,'數量、原值與折舊請確認（累計折舊不可超過原值）。')
 return {id:clean(a.id,40)||id+'-'+no,no,code:clean(a.code,20)||'1500',name,date:a.date||'',unit:clean(a.unit,10)||'件',qty:a.qty,cost:a.cost,depYear:a.depYear,depAcc:a.depAcc,place:clean(a.place,40),note:clean(a.note,80)}
 })
 text='儲存財產登記簿 '+b.assets.length+' 筆'
 }
 b.events.unshift(new Date().toISOString()+' '+(role==='管理員'?'財務主管':role)+' '+text);return text
 }
 check(valid(m)&&m>last,'該月份已鎖定，請切換月份。')
 check(!find||find.date.startsWith(m),'請先切換到該筆月份。')
 check(!b.since||m>=b.since,'不能早於期初月份。')
 let action=''
 if(op==='issue'||op==='resolve'){
 check(audit&&clean(x.reason,100),'限會計或財務主管填寫差異說明。')
 b.issues??=[]
 if(op==='issue'){b.issues.push({id,m,why:clean(x.reason,100)});action='登記未達帳'}
 else {const issue=b.issues.find(v=>v.m===m&&v.id===x.id&&!v.resolution);check(issue,'找不到未結項目');issue.resolution=clean(x.reason,100);action='差異結案'}
 }else if(op==='opening'){
 check(admin&&!b.rows.length&&!last&&money(x.cash)&&money(x.bank),'限財務主管在第一筆登錄前設定。')
 if(x.initial){check(validLines(x.initial),'期初借貸須平衡');b.initial=x.initial;b.since=m;const r=report(b,m);b.opening=[r.cash,r.bank]}else{delete b.initial;delete b.since;b.opening=[x.cash,x.bank]};b.checks={};action='設定期初 '+b.opening.join('／')
 }else if(op==='save'){
 const e={...x.entry}
 if(isSplit(e.type)){
 check(e.items&&validLines(e.items),'請檢查科目代碼與借貸平衡。')
 e.amount=sum(e.items);e.via='現金'
 }
 check(pay&&(!x.id||find)&&(!find||['待覆核','退回'].includes(find.status)),'僅出納可修改待覆核或退回的項目。')
 check(e&&typeof e.date==='string'&&e.date.startsWith(m+'-')&&/^20\d\d-\d\d-\d\d$/.test(e.date)&&new Date(e.date+'T00:00Z').toISOString().slice(0,10)===e.date,'請確認日期和所選月份。')
 check((types.includes(e.type)||extra.includes(e.type)||isSplit(e.type))&&wallets.includes(e.via)&&money(e.amount)&&e.amount>0&&clean(e.note,80),'請輸入摘要及正整數金額。')
 if(e.type==='轉帳')check(!e.dest||(wallets.includes(e.dest)&&e.dest!==e.via),'請選擇不同的轉入帳戶。')
 if(e.type==='零用金撥補')e.via='銀行'
 const list=options(e.type)
 const account=list.length?e.category:undefined
 if(list.length)check(account===unknown||list.includes(account!), '請依單據選科目，或交會計確認。')
 const serial=find?.serial||'NK-'+e.date.replace(/-/g,'')+'-'+(find?.id||id).replace(/-/g,'').slice(0,12).toUpperCase()
 const row={serial,account,dest:e.type==='轉帳'?(e.dest||(e.via==='現金'?'銀行':'現金')):undefined,...details(b,e,actor,find),items:isSplit(e.type)?e.items:undefined,id:find?.id||id,date:e.date,via:e.via,type:e.type,category:e.type==='轉帳'?'內部轉帳':account||clean(e.category,20)||e.type,note:clean(e.note,80),amount:e.amount,status:'待覆核',reason:''}
 if(find)Object.assign(find,row);else b.rows.push(row)
 action=(find?'修改並重送':'新增')+serial+' '+display(row.category)+' '+row.type+' '+row.amount+' '+row.note
 }else if(op==='reconcile'||op==='close'){
 const r=report(b,m)
 check(!b.issues?.some(v=>v.m<=m&&!v.resolution),'尚有未結差異，請完成追查。')
 check(audit&&!b.rows.some(e=>e.date.slice(0,7)<=m&&e.status!=='已入帳'),'請會計確認所有待處理項目已入帳。')
 check(!r.diff&&r.special>=0&&r.cash>=0&&r.bank>=0,'餘額不足，請核對期初和交易。')
 if(op==='reconcile'){
 check(x.cash===r.cash&&x.bank===r.bank,'差額尚未歸零，請核對銀行及現金。')
 const proof:string[]=[]
 for(const [k,rows] of [['1110',x.normal],['1111',x.special]] as const){
 if(!r.details.some(t=>t.account===k)&&!r.bal[k]&&!rows?.length)continue
 check(rows&&x.confirmed,'請核對一般銀行及建堂專戶的全月明細並勾選確認。')
 const a=matchBank(r,k,rows,m)
 check(!a.problems.length,k+' '+a.problems.slice(0,3).join('，'))
 proof.push(k+' 核對 '+a.pairs.length+' 筆',...a.pairs,...a.duplicates.map(v=>'同額人工確認 '+v))
 }
 if(!b.proof)b.proof={}
 b.proof[m]=proof
 b.reconciler??={};b.reconciler[m]=actor
 b.checks[m]={cash:r.cash,bank:r.bank};action='對帳完成'
 }else{
 check(!r.warnings.length,r.warnings[0]||'零用金異常')
 check(b.proof?.[m],'請重新逐筆核對銀行明細。')
 check(admin&&b.checks[m]?.cash===r.cash&&b.checks[m]?.bank===r.bank,'請先完成對帳，再由財務主管鎖帳。')
 check(!b.rows.some(e=>e.date.slice(0,7)<m&&e.date.slice(0,7)>last),'請先結清較早有交易的月份。')
 check(b.reconciler?.[m]&&b.reconciler[m]!==actor,'對帳人與鎖帳主管必須不同。')
 b.versions??=[];b.versions.push({m,label:new Date().toISOString(),flow:{...r.flow}})
 delete b.reopen;b.closed.push(m);action='鎖帳'
 }
 }else{
 check(find,'找不到這筆交易。')
 if(['approve','reject'].includes(op))check(find.maker&&find.maker!==actor&&!find.makers?.includes(actor),'不可覆核本人登錄的單據。舊單無經辦資料時須由出納重新送審。')
 if(['remove','void'].includes(op))check(!b.rows.some(z=>z.source===find.id),'請先處理全部關聯交易。')
 if(op==='remove'&&pay&&['待覆核','退回'].includes(find.status)){check(clean(x.reason,80),'刪除須填原因。');b.rows.splice(b.rows.indexOf(find),1);action='刪除 '+clean(x.reason,80)}
 else if(op==='approve'&&audit&&find.status==='待覆核'){
 const choices=options(find.type)
 action='核准 '+(find.serial||find.id)
 if(choices.length){
 const code=x.classification||find.account
 check(code&&choices.includes(code),'請選定正確科目再核准，若無合適科目請退回查明。')
 if(code!==find.category){
 const why=clean(x.reason,80)
 check(why,'請填寫調整科目的原因。')
 const trail=display(find.category)+' → '+display(code)+' ／ '+why
 find.corrections=[...(find.corrections||[]),new Date().toISOString()+' '+role+' '+trail]
 action+=' 科目調整 '+trail
 }
 if(find.note===summary(find.type,find.category,find.date,find.via))find.note=summary(find.type,code,find.date,find.via)
 find.category=code;find.account=code
 }
 find.reviewer=actor;find.status=find.type==='請款'?'待付款':'已入帳'
 }
 else if(op==='reject'&&audit&&find.status==='待覆核'&&clean(x.reason,80)){find.status='退回';find.reason=clean(x.reason,80);action='退回 '+find.reason}
 else if(op==='pay'&&pay&&find.status==='待付款'){check(find.reviewer!==actor,'付款須由覆核人以外的同工辦理。');find.status='已入帳';action='付款'}
 else if(op==='void'&&admin&&['已入帳','待付款'].includes(find.status)){check(clean(x.reason,80),'撤銷須填原因。');find.status='退回';find.reason='財務主管撤銷：'+clean(x.reason,80)+'，請更正或刪除';action='撤銷 '+clean(x.reason,80)}
 else throw Error('請確認職務、處理狀態或退回原因。')
 action+=' '+find.note+' '+find.amount
 }
 if(!['close','reconcile'].includes(op))for(const k of Object.keys(b.checks))if(k>=m){delete b.checks[k];if(b.proof)delete b.proof[k]}
 b.events.unshift(new Date().toISOString()+' '+(role==='管理員'?'財務主管':role)+' '+m+' '+action)
 return action
}
