import type {NextApiRequest,NextApiResponse} from 'next'
import {getServerSession} from 'next-auth/next'
import {authOptions} from './auth-options'
import {pool} from './db'
import {jobs,lessons} from './training292'
import {createCipheriv,createDecipheriv,randomBytes,createHash,timingSafeEqual} from 'node:crypto'
import {get,put} from '@vercel/blob'
import {TOTP,Secret} from 'otpauth'
import QR from 'qrcode'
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
const otp=(s:string)=>new TOTP({issuer:'NKBBC',label:'Practice',secret:Secret.fromBase32(s),period:30,digits:6})
const cookie='nkpractice292'
const sql='select * from nk_lab292.room where id=1'
const roomTag='practice-v292'
async function snapshot(db:PoolClient,kind:string){
 const {doc,rev}=(await db.query(sql+' for update')).rows[0]
 const progress=(await db.query('select uid, lesson, annual from nk_lab292.learners where seed is not null order by uid')).rows
 const pack=seal(JSON.stringify({version:292,rev,doc,progress}),roomTag)
 const id=(await db.query('insert into nk_lab292.copies(rev,pack,kind) values($1,$2,$3) returning id',[rev,pack,kind])).rows[0].id
 return {pack,id}
}
async function offsite(pack:string,id:string){
 const name='practice292/'+id+'-'+randomBytes(9).toString('hex')+'.enc'
 const obj=await put(name,pack,{access:'private',contentType:'application/octet-stream',addRandomSuffix:false})
 const data=await get(obj.pathname,{access:'private'})
 ok(data&&data.statusCode===200&&await new Response(data.stream).text()===pack,'異地檢查失敗')
 await pool.query('update nk_lab292.copies set remote_path=$1 where id=$2',[obj.pathname,id])
}
async function restore(db:PoolClient,id:string){
 const item=(await db.query('select pack,remote_path from nk_lab292.copies where id=$1',[id])).rows[0]
 ok(item,'找不到備份')
 let pack=item.pack
 if(item.remote_path){
 const data=await get(item.remote_path,{access:'private'})
 ok(data&&data.statusCode===200,'異地備份讀取失敗')
 pack=await new Response(data.stream).text();ok(pack===item.pack,'副本比對失敗')
 }
 const content=unseal(pack,roomTag),x=JSON.parse(content)
 ok(x.version===292&&x.doc.log.length<=jobs.length&&Array.isArray(x.progress),'格式不符')
 await db.query('insert into nk_lab292.recovery(id,restored) values ($1,$2) on conflict(id) do update set restored=excluded.restored,at=now()',[id,seal(content,'check')])
 const copy=(await db.query('select restored from nk_lab292.recovery where id=$1',[id])).rows[0]
 ok(unseal(copy.restored,'check')===content,'還原比對失敗')
 await db.query('update nk_lab292.copies set verified_at=now() where id=$1',[id])
 return (item.remote_path?'第二儲存區':'資料庫')+'副本還原逐欄相符，'+x.doc.log.length+' 筆操作、'+x.progress.length+' 位進度。未覆寫目前練習。'
}
export async function daily(req:NextApiRequest,res:NextApiResponse){
 const expected=Buffer.from('Bearer '+process.env.CRON_SECRET),given=Buffer.from(req.headers.authorization||'')
 if(!process.env.CRON_SECRET||req.method!=='GET'||given.length!==expected.length||!timingSafeEqual(given,expected))return res.status(401).end()
 const db=await pool.connect()
 try{
 await db.query('begin')
 const {pack,id}=await snapshot(db,'每日')
 await db.query('commit')
 const copies=await db.query("insert into nk_books3.copies(area,rev,doc,kind) select area,rev,doc,'每日' from nk_books3.books returning id,area,rev,doc")
 await offsite(pack,id)
 await restore(db,id)
 for(const row of copies.rows){
 await mirror32(db,row)
  }
 await verifyArchive33(db)
 await db.query("delete from nk_lab292.copies where kind='操作' and at<now()-interval '30 days'")
 await db.query("delete from nk_books3.copies where kind='每日' and id not in (select id from nk_books3.copies where kind='每日' order by id desc limit 180)")
 await db.query("delete from nk_books3.copies where kind='異動前' and id not in (select id from nk_books3.copies c where c.kind='異動前' and (select count(*) from nk_books3.copies c2 where c2.area=c.area and c2.kind='異動前' and c2.id>c.id)<60)")
 return res.json({ok:true})
 }catch{await db.query('rollback');return res.status(503).json({ok:false})}finally{db.release()}
}
export async function practice(req:NextApiRequest,res:NextApiResponse){
 res.setHeader('Cache-Control','private,no-store')
 if(req.method!=='POST'||req.headers['content-type']!=='application/json'||!req.headers.origin||req.headers.origin.split('://')[1]!==req.headers.host||req.headers['x-lab']!=='292')return res.status(403).end()
 const session=await getServerSession(req,res,authOptions)
 const uid=session?.user?.id
 if(!uid)return res.status(401).end()
 const db=await pool.connect()
 const x=req.body||{},op=String(x.op),now=Date.now()
 const setCookie=(v:string)=>res.setHeader('Set-Cookie',cookie+'='+v+'; HttpOnly; SameSite=Strict; Path=/api/member/finance; Max-Age='+(v?'1800':'0')+(process.env.NODE_ENV==='production'?'; Secure':''))
 let commit=false
 async function finish(data:unknown){
 await db.query('commit');commit=true;return res.json(data)}
 try{
 await db.query('begin')
 const one=async(s:string,a:unknown[]=[])=>(await db.query(s,a)).rows[0]
 const user=await one('select id from users where id=$1 and is_approved and not must_change_password and auth_version=$2',[uid,session?.user?.authVersion||1])
 ok(user)
 const log=(a:string,d?:string,rev?:number)=>db.query('insert into nk_lab292.events(uid,duty,action,rev) values($1,$2,$3,$4)',[uid,d,a,rev])
 const grant=await one('select duty from nk_lab292.invites where claimed=$1 and not disabled',[uid])
 const role=grant?.duty
 if(op==='status'&&!role)return finish({stage:'invite'})
 if(op==='enroll'||op==='activate')await db.query('insert into nk_lab292.learners(uid) values($1) on conflict do nothing',[uid])
 const l=await one('select * from nk_lab292.learners where uid=$1'+(['ping','status'].includes(op)?'':' for update'),[uid])
 if(op==='exit'){await db.query('update nk_lab292.learners set sid=null where uid=$1',[uid]);setCookie('');await log('離開',role);return finish({stage:role?'verify':'invite'})}
 async function denied(){
 await db.query("update nk_lab292.learners set attempts=(attempts+1)%5,cooldown=case when attempts>=4 then now()+interval '10 minutes' else null end where uid=$1",[uid])
 await log('驗證未通過',role);return finish({error:'代碼無效、過期或已使用。連錯五次請等待十分鐘。'})}
 if(['enroll','verify','activate'].includes(op)){
 ok(l&&(!l.cooldown||l.cooldown.getTime()<now),'請稍後再試，或向主管確認職務。')
 if(op==='enroll'){
 ok(!role&&!l.seed)
 const ticket=hash(String(x.code).trim())
 const invitation=await one('select duty from nk_lab292.invites where digest=$1 and not disabled and claimed is null and expires>now()',[ticket])
 if(!invitation)return denied()
 const base=new Secret({size:20}).base32
 await db.query("update nk_lab292.learners set pending=$1,ticket=$2,pending_until=now()+interval '10 minutes' where uid=$3",[seal(base,uid),ticket,uid])
 await log('開始綁定',invitation.duty)
 return finish({stage:'activate',role:invitation.duty,qr:await QR.toDataURL(otp(base).toString(),{margin:1,width:216})})
 }
 const initial=op==='activate'
 ok(initial?(!role&&!l.seed&&l.pending&&l.pending_until.getTime()>now):role,'請重新領取邀請或驗證。')
 const encrypted=initial?l.pending:l.seed, token=String(x.token)
 const delta=/^\d{6}$/.test(token)?otp(unseal(encrypted,uid)).validate({token,timestamp:now,window:1}):null
 const seq=Math.floor(now/30000)+(delta||0)
 if(delta===null||seq<=Number(l.last_step))return denied()
 const duty=initial?(await one('update nk_lab292.invites set claimed=$1 where digest=$2 and not disabled and claimed is null and expires>now() returning duty',[uid,l.ticket]))?.duty:role
 ok(duty,'邀請已失效。')
 const sid=randomBytes(32).toString('hex')
 await db.query("update nk_lab292.learners set seed=$1,sid=$2,until_at=now()+interval '30 minutes',attempts=0,last_step=$3,ticket=null,pending=null where uid=$4",[encrypted,hash(sid),seq,uid])
 await log('二次驗證',duty);setCookie(sid)
 return finish({stage:'reload'})
 }
 if(!role||!l)return finish({stage:'invite'})
 if(!l.sid||l.sid!==hash(req.cookies[cookie]||'')||l.until_at.getTime()<=now)return finish({stage:'verify',role})
 if(op==='ping')return finish({rev:(await one('select rev from nk_lab292.room where id=1')).rev})
 let msg='',pendingCopy
 if(op==='learn'){
 const annual=x.track==='annual',pos=annual?l.annual:l.lesson
 ok(pos===x.pos&&pos<(annual?12:lessons.length),'請更新課程進度')
 const expected=annual?10000+(pos+1)*1500:lessons[pos][1]
 if(x.amount===expected){
 await db.query(annual?'update nk_lab292.learners set annual=annual+1 where uid=$1':'update nk_lab292.learners set lesson=lesson+1 where uid=$1',[uid])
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
 if(n===6)ok(await one("select id from nk_lab292.events where action='查看單據' and uid=$1 and rev=$2",[uid,room.rev]),'請先查看 C04 發票。')
 doc.log.push({at:new Date().toISOString(),role,choice:job[3],amount:job[4],title:job[1]})
 }
 await db.query('update nk_lab292.room set rev=rev+1,doc=$1 where id=1',[doc])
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
 const copies=role==='主管'?(await db.query("select id,at,rev,kind,remote_path is not null as remote,verified_at from nk_lab292.copies order by id desc limit 20")).rows:[]
 const events=role==='主管'?(await db.query("select at,duty,action,rev from nk_lab292.events where action!='查閱練習帳' order by id desc limit 35")).rows:[]
 const out={stage:'room',rev,role,log:doc.log,round:doc.round,lesson:l.lesson,annual:l.annual,events,copies,msg}
 if(commit)return res.json(out)
 return finish(out)
 }catch(e){if(!commit)await db.query('rollback');return res.status(e instanceof Block?403:503).json({error:e instanceof Block?e.message:'服務暫時無法使用。請先更新確認是否送出。'})}
 finally{db.release()}
}

type Copy32={id:string,area:string,rev:number,doc:unknown,object_path?:string}
export async function mirror32(db:PoolClient,row:Copy32){
 const {id,area,rev,doc}=row
 const encrypted=seal(JSON.stringify({id,area,rev,doc}),'books-v3')
 const obj=await put('books3/'+area+'/'+id+'-'+randomBytes(8).toString('hex')+'.enc',encrypted,{access:'private',contentType:'application/octet-stream'})
 await check32(db,{id,area,rev,doc,object_path:obj.pathname})
 await db.query("update nk_books3.copies set object_path=$2,kind=kind||' · 兩處已比對' where id=$1",[id,obj.pathname])
}
export async function check32(db:PoolClient,row:Copy32){
 let restored=row.doc
 if(row.object_path){
 const data=await get(row.object_path,{access:'private'})
 ok(data&&data.statusCode===200,'無法讀取異地備份')
 const copy=JSON.parse(unseal(await new Response(data.stream).text(),'books-v3'))
 ok(copy.id===row.id&&copy.area===row.area&&copy.rev===row.rev,'副本不符')
 restored=copy.doc
 }
 await db.query('create temporary table if not exists check_books32(doc jsonb) on commit preserve rows')
 await db.query('truncate pg_temp.check_books32')
 try{
 await db.query('insert into pg_temp.check_books32 values($1)',[restored])
 ok((await db.query('select doc=$1::jsonb as same from pg_temp.check_books32',[row.doc])).rows[0]?.same,'還原內容不符')
 await db.query('update nk_books3.copies set checked_at=now() where id=$1',[row.id])
 }finally{await db.query('drop table if exists pg_temp.check_books32')}
}

async function verifyArchive33(db:PoolClient){
 const chunks=await db.query('select doc,part,pieces,payload from nk_books3.archive33 order by doc,part')
 if(!chunks.rows.length)return
 const bytes=Buffer.from(JSON.stringify(chunks.rows.map(x=>[x.doc,x.part,x.pieces,x.payload.toString('base64')])))
 const digest=createHash('sha256').update(bytes).digest('hex')
 const path='archive33/'+digest+'.enc'
 const last=(await db.query('select path from nk_books3.vault_checks where doc=0')).rows[0]
 if(last?.path!==path)await put(path,bytes,{access:'private',contentType:'application/octet-stream',addRandomSuffix:false,allowOverwrite:true})
 const data=await get(path,{access:'private'})
 ok(data&&data.statusCode===200,'無法回讀歷史副本')
 const copy=Buffer.from(await new Response(data.stream).arrayBuffer())
 ok(copy.equals(bytes),'歷史副本不相符')
 await db.query('insert into nk_books3.vault_checks values(0,$1,now()) on conflict(doc) do update set path=excluded.path,verified=now()',[path])
}
