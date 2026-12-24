import type {Book,Entry} from './books'
import {walletCode,type Line} from './ledger31'
export const starts=['同工代墊','預支款','小組預支','慈惠借款']
export const ends:Record<string,string[]>={'歸還代墊':['同工代墊'],'預支核銷':['預支款','小組預支'],'退回預支':['預支款','小組預支'],'收回借款':['慈惠借款']}
export const extra=[...starts,...Object.keys(ends),'零用金撥補','調整傳票']
export type Info={dest?:string,maker?:string,makers?:string[],reviewer?:string,ref?:string,party?:string,source?:string,occurred?:string,paid?:string,settled?:string,due?:string,counters?:string,picture?:string,digest?:string}
export type Work={issues?:{id:string,m:string,why:string,resolution?:string}[],versions?:{m:string,label:string,flow:Record<string,number>}[],reopen?:{by:string,m:string,why:string},reconciler?:Record<string,string>}
export const remaining=(b:Book,z:Entry,skip='')=>z.amount-b.rows.filter(t=>t.id!==skip&&t.source===z.id&&!!ends[t.type]&&t.status!=='退回').reduce((a,t)=>a+t.amount,0)
export const isSplit=(t:string)=>['調整傳票','複合傳票'].includes(t)
export function pairs(e:Entry):Line[]|undefined{
 const wallet=walletCode(e.via),cost=e.account||'費用／'+e.category,n=e.amount
 const map:Record<string,string[]>={'同工代墊':[cost,'2100'],'歸還代墊':['2100',wallet],'預支款':['1265',wallet],'小組預支':['1265',wallet],'慈惠借款':['1210',wallet],'收回借款':[wallet,'1210'],'預支核銷':[cost,'1265'],'退回預支':[wallet,'1265'],'零用金撥補':['1105','1110']}
 const p=Object.hasOwn(map,e.type)?map[e.type]:undefined
 if(p)return [[p[0],n],[p[1],-n]]
}
export function details(b:Book,e:Entry,actor:string,find?:Entry){
 const trim=(v:unknown,max=64)=>typeof v==='string'?v.trim().slice(0,max):''
 const check=(v:unknown,t:string)=>{if(!v)throw Error(t)}
 const ref=trim(e.ref).toUpperCase(),party=trim(e.party),source=trim(e.source,100)
 const date=(d?:string)=>{if(!d)return '';check(/^20\d\d-\d\d-\d\d$/.test(d)&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d,'請確認各日期');return d}
 const r=b.rows.find(z=>z.id===source)
 if(starts.includes(e.type))check(party,'請填同工、小組或案件代號。')
 if(ends[e.type]){
 check(r&&r.status==='已入帳'&&ends[e.type].includes(r.type)&&r.date<=e.date,'請選擇已入帳的原單並核對日期。')
 if(r)check(e.amount<=remaining(b,r,find?.id),'超過原單未結清金額。')
 }
 if(e.type==='調整傳票')check(r&&r.status==='已入帳'&&r.date<=e.date&&e.note,'請選原傳票並在摘要說明調整原因。')
 const picture=trim(e.picture,240001),digest=trim(e.digest,100)
 check(!picture||(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(picture)&&picture.length<=240000&&digest),'附件須為壓縮後的 JPEG。')
 check(!b.rows.some(z=>z.id!==find?.id&&((ref&&z.ref===ref)||(digest&&z.digest===digest))),'憑證號或附件重複，請查原單。')
 return {counters:e.type==='奉獻'?trim(e.counters,40):'',makers:Array.from(new Set([...(find?.makers||[]),...(find?.maker?[find.maker]:[]),actor])),maker:actor,reviewer:'',ref,party:party||r?.party||'',source:ends[e.type]||e.type==='調整傳票'?source:'',occurred:['支出','請款','同工代墊','預支核銷'].includes(e.type)?date(e.occurred)||e.date:'',paid:['支出','歸還代墊','預支款','小組預支','慈惠借款'].includes(e.type)?date(e.paid)||e.date:'',settled:e.type==='預支核銷'?date(e.settled)||e.date:'',due:date(e.due),picture,digest}
}

export function cashQueue(book:Book){
 const list:{note:string,date:string,left:number}[]=[]
 for(const z of book.rows.filter(t=>t.status==='已入帳').sort((a,b)=>a.date.localeCompare(b.date))){
 if(z.via==='現金'&&['支出','請款'].includes(z.type))list.push({note:z.note,date:z.date,left:z.amount})
 if(z.type==='零用金撥補'){
 let n=z.amount
 for(const t of list){const used=Math.min(t.left,n);t.left-=used;n-=used;if(!n)break}
 }
 }
 return list.filter(t=>t.left>0)
}
