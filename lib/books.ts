export const types=['奉獻','收入','支出','請款','轉帳']
export const wallets=['現金','銀行']
export const roles=['出納','會計','管理員']
export type Entry={id:string,date:string,type:string,via:string,amount:number,note:string,category:string,status:string,reason:string}
export type Book={rows:Entry[],opening:number[],checks:Record<string,{bank:number,cash:number}>,closed:string[],events:string[]}
export const blank=():Book=>({rows:[],opening:[0,0],checks:{},closed:[],events:[]})
export function lines(r:Entry){
 const incoming=['奉獻','收入'].includes(r.type)
 const pair=r.type==='轉帳'?[r.via==='銀行'?'現金':'銀行',r.via]:incoming?[r.via,r.type+'／'+r.category]:['費用／'+r.category,r.via]
 return {date:r.date,note:r.note,debit:pair[0],credit:pair[1],amount:r.amount,id:r.id}
}
export function report(b:Book,m:string){
 const all=b.rows.filter(r=>r.status==='已入帳'&&r.date.slice(0,7)<=m).sort((a,z)=>a.date.localeCompare(z.date))
 const journal=all.map(lines)
 let [cash,bank]=b.opening,inc=0,out=0,prior=cash+bank
 for(const j of journal){
 const n=j.amount
 cash+=j.debit==='現金'?n:j.credit==='現金'?-n:0
 bank+=j.debit==='銀行'?n:j.credit==='銀行'?-n:0
 const income=/^(奉獻|收入)／/.test(j.credit)?n:0,expense=j.debit.startsWith('費用／')?n:0
 if(j.date.startsWith(m)){inc+=income;out+=expense}else prior+=income-expense
 }
 return {cash,bank,inc,out,prior,journal:journal.filter(r=>r.date.startsWith(m)),all:journal}
}
function check(ok:unknown,msg:string):asserts ok{if(!ok)throw Error(msg)}
const money=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=999999999
const valid=(m:string)=>typeof m==='string'&&/^20\d\d-(0[1-9]|1[012])$/.test(m)
const clean=(s:unknown,n:number)=>typeof s==='string'&&s.trim().length<=n?s.trim():''
export function update(b:Book,role:string,x:{op:string,m:string,entry:Entry,id:string,reason:string,cash:number,bank:number},id:string){
 const admin=role==='管理員',pay=admin||role==='出納',audit=admin||role==='會計'
 const {op,m}=x,find=b.rows.find(r=>r.id===x.id)
 const last=b.closed.at(-1)||''
 check(valid(m)&&m>last,'該月份已鎖定，請切換月份。')
 check(!find||find.date.startsWith(m),'請先切換到該筆月份。')
 let action=''
 if(op==='opening'){
 check(admin&&!b.rows.length&&!last&&money(x.cash)&&money(x.bank),'限管理員在第一筆登錄前設定。')
 b.opening=[x.cash,x.bank];b.checks={};action='設定期初 '+b.opening.join('／')
 }else if(op==='save'){
 const e=x.entry
 check(pay&&(!x.id||find)&&(!find||['待覆核','退回'].includes(find.status)),'僅出納可修改待覆核或退回的項目。')
 check(e&&typeof e.date==='string'&&e.date.startsWith(m+'-')&&/^20\d\d-\d\d-\d\d$/.test(e.date)&&new Date(e.date+'T00:00Z').toISOString().slice(0,10)===e.date,'請確認日期和所選月份。')
 check(types.includes(e.type)&&wallets.includes(e.via)&&money(e.amount)&&e.amount>0&&clean(e.note,80),'請輸入摘要及正整數金額。')
 const row={id:find?.id||id,date:e.date,via:e.via,type:e.type,category:e.type==='轉帳'?'內部轉帳':clean(e.category,20)||'一般',note:clean(e.note,80),amount:e.amount,status:'待覆核',reason:''}
 if(find)Object.assign(find,row);else b.rows.push(row)
 action=(find?'修改並重送':'新增')+row.type+' '+row.amount+' '+row.note
 }else if(op==='reconcile'||op==='close'){
 const r=report(b,m)
 check(audit&&!b.rows.some(e=>e.date.slice(0,7)<=m&&e.status!=='已入帳'),'請會計確認所有待處理項目已入帳。')
 check(r.cash>=0&&r.bank>=0,'餘額不足，請核對期初和交易。')
 if(op==='reconcile'){
 check(x.cash===r.cash&&x.bank===r.bank,'差額尚未歸零，請核對銀行及現金。')
 b.checks[m]={cash:r.cash,bank:r.bank};action='對帳完成'
 }else{
 check(admin&&b.checks[m]?.cash===r.cash&&b.checks[m]?.bank===r.bank,'請先完成對帳，再由管理員鎖帳。')
 check(!b.rows.some(e=>e.date.slice(0,7)<m&&e.date.slice(0,7)>last),'請先結清較早有交易的月份。')
 b.closed.push(m);action='鎖帳'
 }
 }else{
 check(find,'找不到這筆交易。')
 if(op==='remove'&&pay&&['待覆核','退回'].includes(find.status)){b.rows.splice(b.rows.indexOf(find),1);action='刪除'}
 else if(op==='approve'&&audit&&find.status==='待覆核'){find.status=find.type==='請款'?'待付款':'已入帳';action='核准'}
 else if(op==='reject'&&audit&&find.status==='待覆核'&&clean(x.reason,80)){find.status='退回';find.reason=clean(x.reason,80);action='退回 '+find.reason}
 else if(op==='pay'&&pay&&find.status==='待付款'){find.status='已入帳';action='付款'}
 else if(op==='void'&&admin&&['已入帳','待付款'].includes(find.status)){find.status='退回';find.reason='管理員撤銷，請更正或刪除';action='撤銷'}
 else throw Error('請確認職務、處理狀態或退回原因。')
 action+=' '+find.note+' '+find.amount
 }
 if(!['close','reconcile'].includes(op))for(const k of Object.keys(b.checks))if(k>=m)delete b.checks[k]
 b.events.unshift(new Date().toISOString()+' '+role+' '+m+' '+action)
 return action
}
