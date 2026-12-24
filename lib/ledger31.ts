import {subjects} from './accounts34'
import {pairs} from './work32'
import type {Book,Entry} from './books'
export type Line=[string,number]
export type Bank=[string,number,number]
export type Detail={account:string,amount:number,date:string,note:string,id:string}
export const codes:Record<string,string>={'1105':'零用金','1110':'一般銀行','1111':'建堂專戶','1210':'應收款','1265':'暫付款','1500':'固定資產','2100':'應付款','2145':'代收款','2990':'其他負債','3110':'基金','3110A':'指定基金','3111':'準備基金孳息','3533':'累積餘絀','5536':'雜項購置（歷史）',...subjects}
export const title=(k:string)=>k+(codes[k]?' '+codes[k]:'')
export const walletCode=(w:string)=>w==='現金'?'1105':w==='建堂專戶'?'1111':'1110'
export const validLines=(v:Line[])=>Array.isArray(v)&&v.length>=2&&v.length<=250&&v.every(x=>Array.isArray(x)&&x.length===2&&typeof x[0]==='string'&&Object.hasOwn(codes,x[0])&&Number.isSafeInteger(x[1])&&x[1]!==0&&Math.abs(x[1])<=999999999)&&!v.reduce((s,x)=>s+x[1],0)
export const sum=(a:Line[])=>a.reduce((s,[,n])=>s+Math.max(n,0),0)
export function journalLines(e:Entry):Line[]{
 if(e.items)return e.items
 const paired=pairs(e);if(paired)return paired
 const w=walletCode(e.via),n=e.amount
 if(e.type==='轉帳'){const dest=e.dest?walletCode(e.dest):(w==='1105'?'1110':'1105');return [[dest,n],[w,-n]]}
 if(e.account&&Object.hasOwn(subjects,e.account))return /^[47]/.test(e.account)?[[w,n],[e.account,-n]]:[[e.account,n],[w,-n]]
 if(e.type==='收入'||e.type==='奉獻')return [[w,n],[(e.type==='收入'?'其他收入／':'奉獻／')+e.category,-n]]
 return [['費用／'+e.category,n],[w,-n]]
}
export function group(k:string){
 if(k.startsWith('費用／')||/^[56]/.test(k))return '支出'
 if(/^[47]/.test(k)||/^(其他收入|奉獻)／/.test(k))return '收入'
 return k.startsWith('1')?'資產':k.startsWith('2')?'負債':'基金及淨值'
}
export function ledger(b:Book,m:string){
 const bal:Record<string,number>={},flow:Record<string,number>={},opening:Record<string,number>={}
 const details:Detail[]=[],warnings:string[]=[]
 const base:Line[]=b.initial||[['1105',b.opening[0]],['1110',b.opening[1]],['3533',-b.opening[0]-b.opening[1]]]
 function post(k:string,n:number,start:boolean){
 bal[k]=(bal[k]||0)+n
 const target=start?opening:flow
 target[k]=(target[k]||0)+n
 }
 for(const [k,n] of base)post(k,n,true)
 for(const e of b.rows.filter(z=>z.status==='已入帳'&&z.date.slice(0,7)<=m).sort((a,z)=>a.date.localeCompare(z.date))){
 const start=!e.date.startsWith(m)
 for(const [account,amount] of journalLines(e)){
 post(account,amount,start)
 if(!start)details.push({account,amount,date:e.date,note:e.note,id:e.id})
 }
 if(!start&&journalLines(e).some(([k])=>k==='1105')&&bal['1105']<0)warnings.push(e.date+' 零用金 '+bal['1105']+' 元，請確認支付日期或代墊。')
 }
 const net=(g:string,src:Record<string,number>)=>Object.keys(src).reduce((n,k)=>n+(group(k)===g?src[k]:0),0)
 const inc=-net('收入',flow),out=net('支出',flow),assets=net('資產',bal),liability=-net('負債',bal),funds=-net('基金及淨值',bal),earned=-net('收入',bal)-net('支出',bal)
 const value=(k:string)=>bal[k]||0
 return {details,bal,opening,flow,inc,out,assets,liability,funds,earned,warnings,cash:value('1105'),bank:value('1110'),special:value('1111'),diff:assets-liability-funds-earned}
}
export function matchBank(r:ReturnType<typeof ledger>,k:string,rows:Bank[],m:string){
 const left=r.details.filter(x=>x.account===k)
 const problems:string[]=[],pairs:string[]=[],duplicates:string[]=[],seen=new Set<string>()
 let running=r.opening[k]||0
 if(!Array.isArray(rows)||rows.length>3000)throw Error('銀行明細格式錯誤')
 for(const [i,row] of rows.entries()){
 if(!Array.isArray(row)||row.length!==3||typeof row[0]!=='string'||!row[0].startsWith(m+'-')||!row[1]||!row.slice(1).every(Number.isSafeInteger))throw Error('第 '+(i+1)+' 列日期或金額不符。')
 const [date,n,balance]=row,key=date+' '+n
 if(seen.has(key))duplicates.push(key)
 seen.add(key)
 running+=n
 if(running!==balance)problems.push('第 '+(i+1)+' 列餘額不符')
 const idx=left.findIndex(t=>t.date===date&&t.amount===n)
 if(idx<0)problems.push(key+' 未找到交易')
 else pairs.push(key+' → '+left.splice(idx,1)[0].note)
 }
 for(const item of left)problems.push(item.date+' '+item.amount+' 帳上有、明細缺少')
 if(running!==(r.bal[k]||0))problems.push('期末餘額不符')
 return {pairs,problems,duplicates}
}
