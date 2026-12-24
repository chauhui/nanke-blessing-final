import type {NextApiRequest,NextApiResponse} from 'next'


import {pool} from './db'
import {jobs,lessons} from './training292'
import {createCipheriv,createDecipheriv,randomBytes,createHash,timingSafeEqual} from 'node:crypto'
import {get,put} from '@vercel/blob'


import type { PoolClient } from 'pg'

class Block extends Error {}
function ok(v:unknown,msg='請重新登入並確認你的練習權限。'): asserts v {if(!v)throw new Block(msg)}
const hash=(x:string)=>createHash('sha256').update(x).digest('hex')
function key(tag=''){const k=(tag.startsWith('books')?process.env.LAB292_KEY_BOOKS:process.env.LAB292_KEY_PRACTICE)||process.env.LAB292_KEY;ok(k&&/^[a-f0-9]{64}$/i.test(k),'服務尚未啟用。');return Buffer.from(k,'hex')}
function seal(x:string,tag:string){
 const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key(tag),iv)
 c.setAAD(Buffer.from(tag))
 return 'v1.'+Buffer.concat([iv,c.update(x,'utf8'),c.final(),c.getAuthTag()]).toString('base64')
}
function unseal(x:string,tag:string){
 const raw=Buffer.from(x.startsWith('v1.')?x.slice(3):x,'base64'),d=createDecipheriv('aes-256-gcm',key(tag),raw.subarray(0,12))
 d.setAAD(Buffer.from(tag));d.setAuthTag(raw.subarray(-16))
 return Buffer.concat([d.update(raw.subarray(12,-16)),d.final()]).toString('utf8')
}
const sql='select * from nk_demo292.room where id=1'
const roomTag='demo-v292'
async function snapshot(db:PoolClient,kind:string){
 const {doc,rev}=(await db.query(sql+' for update')).rows[0]
 const progress=(await db.query('select uid, lesson, annual from nk_demo292.learners where true order by uid')).rows
 const pack=seal(JSON.stringify({version:292,rev,doc,progress}),roomTag)
 const id=(await db.query('insert into nk_demo292.copies(rev,pack,kind) values($1,$2,$3) returning id',[rev,pack,kind])).rows[0].id
 return {pack,id}
}
async function offsite(pack:string,id:string){
 const name='demo292/'+id+'-'+randomBytes(9).toString('hex')+'.enc'
 const obj=await put(name,pack,{access:'private',contentType:'application/octet-stream',addRandomSuffix:false})
 const data=await get(obj.pathname,{access:'private'})
 ok(data&&data.statusCode===200&&await new Response(data.stream).text()===pack,'異地檢查失敗')
 await pool.query('update nk_demo292.copies set remote_path=$1 where id=$2',[obj.pathname,id])
}
async function restore(db:PoolClient,id:string){
 const item=(await db.query('select pack,remote_path from nk_demo292.copies where id=$1',[id])).rows[0]
 ok(item,'找不到備份')
 let pack=item.pack
 if(item.remote_path){
 const data=await get(item.remote_path,{access:'private'})
 ok(data&&data.statusCode===200,'異地備份讀取失敗')
 pack=await new Response(data.stream).text();ok(pack===item.pack,'副本比對失敗')
 }
 const content=unseal(pack,roomTag),x=JSON.parse(content)
 ok(x.version===292&&x.doc.log.length<=jobs.length&&Array.isArray(x.progress),'格式不符')
 await db.query('insert into nk_demo292.recovery(id,restored) values ($1,$2) on conflict(id) do update set restored=excluded.restored,at=now()',[id,seal(content,'check')])
 const copy=(await db.query('select restored from nk_demo292.recovery where id=$1',[id])).rows[0]
 ok(unseal(copy.restored,'check')===content,'還原比對失敗')
 await db.query('update nk_demo292.copies set verified_at=now() where id=$1',[id])
 return (item.remote_path?'第二儲存區':'資料庫')+'副本還原逐欄相符，'+x.doc.log.length+' 筆操作、'+x.progress.length+' 位進度。未覆寫目前練習。'
}
export async function demo(req:NextApiRequest,res:NextApiResponse){
 res.setHeader('Cache-Control','private,no-store')
 if(req.method!=='POST'||req.headers['content-type']!=='application/json'||!req.headers.origin||req.headers.origin.split('://')[1]!==req.headers.host||req.headers['x-lab']!=='292')return res.status(403).end()
 const db=await pool.connect()
 const x=req.body||{},op=String(x.op)
 let commit=false
 async function finish(data:unknown){
 await db.query('commit');commit=true;return res.json(data)}
 try{
 await db.query('begin')
 const one=async(s:string,a:unknown[]=[])=>(await db.query(s,a)).rows[0]
 if(op==='login'){
 const name=String(x.name).trim()
 const account=await one('select uid, secret from nk_demo292.accounts where uid=$1 and expires>now() and (blocked is null or blocked<now()) for update',[name])
 if(!account||!timingSafeEqual(Buffer.from(hash(String(x.password))),Buffer.from(account.secret))){
 if(account)await db.query("update nk_demo292.accounts set failures=(failures+1)%8,blocked=case when failures>=7 then now()+interval '2 minutes' else null end where uid=$1",[name])
 return finish({error:'帳密有誤或帳號已到期。連續錯誤 8 次請等兩分鐘。'})
 }
 const prior=await one('select sid from nk_demo292.learners where uid=$1 and until_at>now() for update',[name])
 if(prior?.sid)await db.query('insert into nk_books3.audit(actor,action) values($1,$2)',['demo:login','替換登入 '+hash('device36:'+prior.sid)])
 const token=randomBytes(32).toString('hex')
 await db.query("update nk_demo292.accounts set failures=0,blocked=null where uid=$1",[name])
 await db.query("update nk_demo292.learners set sid=$1,until_at=now()+interval '2 hours' where uid=$2",[hash(token),name])
 return finish({stage:'reload',token})
 }
 const l=await one('select l.*,a.duty from nk_demo292.learners l join nk_demo292.accounts a using(uid) where l.sid=$1 and until_at>now() and expires>now()'+(['ping','status'].includes(op)?'':' for update of l'),[hash(req.headers.authorization||'')])
 if(!l){
 const moved=req.headers.authorization&&await one("select 1 from nk_books3.audit where actor='demo:login' and action=$1 and at>now()-interval '2 hours'",['替換登入 '+hash('device36:'+hash(req.headers.authorization))])
 return finish({stage:'login',msg:moved?'此帳號已在其他裝置或分頁登入，這裡已登出。請在新裝置繼續。':req.headers.authorization?'登入已失效，請重新登入。':''})
 }
 const uid=l.uid,role=l.duty
 if(op==='exit'){await db.query('update nk_demo292.learners set sid=null where uid=$1',[uid]);return finish({stage:'login'})}
 const log=(a:string,d?:string,rev?:number)=>db.query('insert into nk_demo292.events(uid,duty,action,rev) values($1,$2,$3,$4)',[uid,d,a,rev])
 if(op==='ping')return finish({rev:(await one('select rev from nk_demo292.room where id=1')).rev})
 let msg='',pendingCopy
 if(op==='learn'){
 const annual=x.track==='annual',pos=annual?l.annual:l.lesson
 ok(pos===x.pos&&pos<(annual?12:lessons.length),'請更新課程進度')
 const expected=annual?10000+(pos+1)*1500:lessons[pos][1]
 if(x.amount===expected){
 await db.query(annual?'update nk_demo292.learners set annual=annual+1 where uid=$1':'update nk_demo292.learners set lesson=lesson+1 where uid=$1',[uid])
 if(annual)l.annual++;else l.lesson++
 msg='答對了，進度已保存。'
 }else msg='請再核對題目中的金額。'
 await log('個人練習',role)
 }else if(['send','restart'].includes(op)){
 const room=await one(sql+' for update')
 ok(x.rev===room.rev,'已有新進度，請更新後核對，請勿重複送出。')
 let doc=room.doc
 if(op==='restart'){
 ok(role==='主管'&&doc.log.length===jobs.length,'限主管於完訓後另開一輪。')
 await snapshot(db,'結業')
 doc={round:doc.round+1,log:[],receipt:null}
 }else{
 const n=doc.log.length,job=jobs[n]
 ok(job&&job[0]===role,'請交給下一位同工。')
 if(job[3]!==x.choice||x.amount!==job[4]||(n===5&&!x.attach)||(n===6&&!l.sid)) {
 await log('重試 '+(n+1),role,room.rev);return finish({error:'請重看單據、金額與處理方式。尚未入帳。'})
 }
 if(n===5)doc.receipt=seal('模擬發票 C04｜文具用品｜480 元｜僅供練習',roomTag)
 if(n===6)ok(await one("select id from nk_demo292.events where action='查看單據' and uid=$1 and rev=$2",[uid,room.rev]),'請先查看 C04 發票。')
 doc.log.push({at:new Date().toISOString(),role,choice:job[3],amount:job[4],title:job[1]})
 }
 await db.query('update nk_demo292.room set rev=rev+1,doc=$1 where id=1',[doc])
 await log(op==='restart'?'開新輪次':'提交 '+doc.log.length,role,room.rev+1)
 await snapshot(db,'操作')
 msg='已同步至共用練習帳。'
 }else if(op==='backup'||op==='restore'){
 ok(role==='主管')
 if(op==='backup')pendingCopy=await snapshot(db,'手動')
 else msg=await restore(db,String(x.id))
 await log(op==='backup'?'建立備份':'還原檢查',role)
 }else ok(['status','receipt'].includes(op))
 const {rev,doc}=await one(sql)
 if(op==='receipt'){
 ok(doc.receipt)
 await log('查看單據',role,rev)
 return finish({receipt:unseal(doc.receipt,roomTag)})
 }
 await log('查閱練習帳',role,rev)
 if(pendingCopy){
 await db.query('commit');commit=true
 try{await offsite(pendingCopy.pack,pendingCopy.id);msg='加密備份已寫入兩處並讀回核對。'}catch{msg='資料庫已有快照，第二儲存區寫入失敗，請通知管理員。'}
 }
 const copies=role==='主管'?(await db.query("select id,at,rev,kind,remote_path is not null as remote,verified_at from nk_demo292.copies order by id desc limit 20")).rows:[]
 const events=role==='主管'?(await db.query("select at,duty,action,rev from nk_demo292.events where action!='查閱練習帳' order by id desc limit 35")).rows:[]
 const out={stage:'room',rev,role,log:doc.log,round:doc.round,lesson:l.lesson,annual:l.annual,events,copies,msg}
 if(commit)return res.json(out)
 return finish(out)
 }catch(e){if(!commit)await db.query('rollback');return res.status(e instanceof Block?403:503).json({error:e instanceof Block?e.message:'服務暫時無法使用。請先更新確認是否送出。'})}
 finally{db.release()}
}
