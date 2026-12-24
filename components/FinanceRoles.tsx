import {useState,useEffect} from 'react'
export const label=(r:string)=>r==='管理員'?'財務主管':r
export type Grant={site?:boolean,id:string,duties?:string[],history?:boolean}
export async function staffRequest(body:object){
 const r=await fetch('/api/books/',{method:'POST',headers:{'X-Books':'3','Content-Type':'application/json'},body:JSON.stringify(body)})
 const data=await r.json()
 if(!r.ok)throw Error(data.error||'無法載入職務')
 return data
}
export function useRoles(active:boolean,site?:(v:boolean)=>void){
 const [list,set]=useState<string[]>([])
 useEffect(()=>{
 let live=true,sequence=0
 if(!active){site?.(false);set([]);return}
 async function reload(){
 if(document.hidden)return
 const n=++sequence
 try{const d=await staffRequest({op:'mine'});if(live&&n===sequence){set(d.duties);site?.(!!d.owner)}}
 catch{if(live&&n===sequence){set([]);site?.(false)}}
 }
 void reload()
 const timer=setInterval(reload,30000)
 window.addEventListener('focus',reload);window.addEventListener('finance-change',reload)
 return ()=>{live=false;clearInterval(timer);window.removeEventListener('focus',reload);window.removeEventListener('finance-change',reload)}
 },[active])
 return list
}
export function RoleChecks({user,name,done}:{user:Grant,name:string,done:(v:Grant)=>void}){
 const [admin,site]=useState(!!user.site)
 const [roles,set]=useState(user.duties||[]),[history,read]=useState(!!user.history),[msg,say]=useState(''),[busy,wait]=useState(false)
 useEffect(()=>{site(!!user.site);set(user.duties||[]);read(!!user.history)},[user])
 async function save(){
 if(!confirm(name+(admin?'【網站管理員】':'【無網站管理權】')+'　'+(roles.length?roles.map(label).join('、')+(history?'（可查歷史）':''):'撤銷財務權限')+'，確定儲存？'))return
 wait(true)
 try{const v={site:admin,id:user.id,duties:roles,history:roles.length>0&&history}
 await staffRequest({op:'assign',site:admin,previousSite:!!user.site,target:user.id,duties:roles,history:v.history,previous:user.duties||[],past:!!user.history})
 done(v);read(v.history);say('已儲存');window.dispatchEvent(new Event('finance-change'))
 }catch(e){say(e instanceof Error?e.message:'儲存失敗')}finally{wait(false)}
 }
 return <fieldset disabled={busy} className="mt-2 flex flex-wrap items-center gap-3 text-sm text-[#315744]"><legend className="text-xs text-[#966637]">兼任職務（不改變教會角色）</legend>
 {['會計','出納','管理員'].map(r=><label key={r} style={{display:'flex',alignItems:'center',gap:5}}><input type="checkbox" checked={roles.includes(r)} onChange={e=>{say('');set(e.target.checked?[...roles,r]:roles.filter(v=>v!==r))}}/>{label(r)}</label>)}
 <label style={{display:'flex',alignItems:'center',gap:5}}><input type="checkbox" disabled={!roles.length} checked={roles.length>0&&history} onChange={e=>{say('');read(e.target.checked)}}/>雲端歷史查詢（唯讀）</label>
 <label style={{display:'flex',alignItems:'center',gap:5}}><input type="checkbox" checked={admin} onChange={e=>{site(e.target.checked);say('')}}/>網站管理員</label>
 <button type="button" className="rounded-xl bg-[#315744] px-3 py-2 text-white" onClick={save}>儲存兼任職務</button><span role="status">{msg}</span></fieldset>
}