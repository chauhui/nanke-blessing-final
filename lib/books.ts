import {ledger,matchBank,validLines,sum,type Line,type Bank} from './ledger31'
export const types=['奉獻','收入','支出','請款','轉帳']
export const wallets=['現金','銀行']
export const roles=['出納','會計','管理員']
export type Entry={items?:Line[],id:string,date:string,type:string,via:string,amount:number,note:string,category:string,status:string,reason:string}
export type Book={initial?:Line[],since?:string,proof?:Record<string,string[]>,rows:Entry[],opening:number[],checks:Record<string,{bank:number,cash:number}>,closed:string[],events:string[]}
export const blank=():Book=>({rows:[],opening:[0,0],checks:{},closed:[],events:[]})
export const report=ledger
function check(ok:unknown,msg:string):asserts ok{if(!ok)throw Error(msg)}
const money=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=999999999
const valid=(m:string)=>typeof m==='string'&&/^20\d\d-(0[1-9]|1[012])$/.test(m)
const clean=(s:unknown,n:number)=>typeof s==='string'&&s.trim().length<=n?s.trim():''
export function update(b:Book,role:string,x:{initial?:Line[],normal?:Bank[],special?:Bank[],confirmed?:boolean,op:string,m:string,entry:Entry,id:string,reason:string,cash:number,bank:number},id:string){
 const admin=role==='管理員',pay=admin||role==='出納',audit=admin||role==='會計'
 const {op,m}=x,find=b.rows.find(r=>r.id===x.id)
 const last=b.closed.at(-1)||''
 check(valid(m)&&m>last,'該月份已鎖定，請切換月份。')
 check(!find||find.date.startsWith(m),'請先切換到該筆月份。')
 check(!b.since||m>=b.since,'不能早於期初月份。')
 let action=''
 if(op==='opening'){
 check(admin&&!b.rows.length&&!last&&money(x.cash)&&money(x.bank),'限財務主管在第一筆登錄前設定。')
 if(x.initial){check(validLines(x.initial),'期初借貸須平衡');b.initial=x.initial;b.since=m;const r=report(b,m);b.opening=[r.cash,r.bank]}else{delete b.initial;delete b.since;b.opening=[x.cash,x.bank]};b.checks={};action='設定期初 '+b.opening.join('／')
 }else if(op==='save'){
 const e={...x.entry}
 if(e.type==='複合傳票'){
 check(e.items&&validLines(e.items),'請檢查科目代碼與借貸平衡。')
 e.amount=sum(e.items);e.via='現金'
 }
 check(pay&&(!x.id||find)&&(!find||['待覆核','退回'].includes(find.status)),'僅出納可修改待覆核或退回的項目。')
 check(e&&typeof e.date==='string'&&e.date.startsWith(m+'-')&&/^20\d\d-\d\d-\d\d$/.test(e.date)&&new Date(e.date+'T00:00Z').toISOString().slice(0,10)===e.date,'請確認日期和所選月份。')
 check((types.includes(e.type)||e.type==='複合傳票')&&wallets.includes(e.via)&&money(e.amount)&&e.amount>0&&clean(e.note,80),'請輸入摘要及正整數金額。')
 const row={items:e.type==='複合傳票'?e.items:undefined,id:find?.id||id,date:e.date,via:e.via,type:e.type,category:e.type==='轉帳'?'內部轉帳':clean(e.category,20)||'一般',note:clean(e.note,80),amount:e.amount,status:'待覆核',reason:''}
 if(find)Object.assign(find,row);else b.rows.push(row)
 action=(find?'修改並重送':'新增')+row.type+' '+row.amount+' '+row.note
 }else if(op==='reconcile'||op==='close'){
 const r=report(b,m)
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
 b.checks[m]={cash:r.cash,bank:r.bank};action='對帳完成'
 }else{
 check(!r.warnings.length,r.warnings[0]||'零用金異常')
 check(b.proof?.[m],'請重新逐筆核對銀行明細。')
 check(admin&&b.checks[m]?.cash===r.cash&&b.checks[m]?.bank===r.bank,'請先完成對帳，再由財務主管鎖帳。')
 check(!b.rows.some(e=>e.date.slice(0,7)<m&&e.date.slice(0,7)>last),'請先結清較早有交易的月份。')
 b.closed.push(m);action='鎖帳'
 }
 }else{
 check(find,'找不到這筆交易。')
 if(op==='remove'&&pay&&['待覆核','退回'].includes(find.status)){b.rows.splice(b.rows.indexOf(find),1);action='刪除'}
 else if(op==='approve'&&audit&&find.status==='待覆核'){find.status=find.type==='請款'?'待付款':'已入帳';action='核准'}
 else if(op==='reject'&&audit&&find.status==='待覆核'&&clean(x.reason,80)){find.status='退回';find.reason=clean(x.reason,80);action='退回 '+find.reason}
 else if(op==='pay'&&pay&&find.status==='待付款'){find.status='已入帳';action='付款'}
 else if(op==='void'&&admin&&['已入帳','待付款'].includes(find.status)){find.status='退回';find.reason='財務主管撤銷，請更正或刪除';action='撤銷'}
 else throw Error('請確認職務、處理狀態或退回原因。')
 action+=' '+find.note+' '+find.amount
 }
 if(!['close','reconcile'].includes(op))for(const k of Object.keys(b.checks))if(k>=m){delete b.checks[k];if(b.proof)delete b.proof[k]}
 b.events.unshift(new Date().toISOString()+' '+(role==='管理員'?'財務主管':role)+' '+m+' '+action)
 return action
}
