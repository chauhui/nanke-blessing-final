import {check32,mirror32} from '@/lib/finance292'
import type {NextApiRequest, NextApiResponse} from 'next'
import {getServerSession} from 'next-auth/next'
import {authOptions} from '@/lib/auth-options'
import {pool} from '@/lib/db'
import {randomUUID,createHash} from 'node:crypto'
import {roles,blank,update} from '@/lib/books'
export const config={api:{bodyParser:{sizeLimit:'460kb'}}}
export default async function books(req:NextApiRequest,res:NextApiResponse){
 res.setHeader('Cache-Control','private,no-store')
 if(req.method!=='POST'||req.headers.origin?.split('://')[1]!==req.headers.host||req.headers['x-books']!=='3'||req.headers['content-type']!=='application/json')return res.status(403).end()
 const x=req.body||{},demo=req.headers['x-demo']==='1',area=demo?'demo':'trial'
 const session=demo?null:await getServerSession(req,res,authOptions)
 const db=await pool.connect()
 let error='目前沒有操作權限，請重新登入或聯絡網站管理員。'
 function allow(v:unknown,msg?:string){if(!v){if(msg)error=msg;throw Error('blocked')}}
 try{
 await db.query('begin')
 const query=(s:string,p:unknown[]=[])=>db.query(s,p)
 const one=async(s:string,p:unknown[]=[])=>(await query(s,p)).rows[0]
 const done=async(data:unknown)=>{await query('commit');return res.json(data)}
 let duties:string[]=[];let uid='',role='',owner=false,history=false
 if(demo){
 const a=await one('select a.uid,a.duty from nk_demo292.accounts a join nk_demo292.learners l using(uid) where sid=$1 and until_at>now() and expires>now()',[createHash('sha256').update(req.headers.authorization||'').digest('hex')])
 if(!a){
 const sid=createHash('sha256').update(req.headers.authorization||'').digest('hex')
 const moved=await one("select 1 from nk_books3.audit where actor='demo:login' and action=$1 and at>now()-interval '2 hours'",['替換登入 '+createHash('sha256').update('device36:'+sid).digest('hex')])
 return await done({expired:true,error:moved?'此帳號已在其他裝置或分頁登入。請在新裝置繼續，先核對最後一筆，請勿重送。':'登入已失效，請重新登入後核對最後一筆。'})
 }
 uid=a.uid;role=a.duty==='主管'?'管理員':a.duty
 }else{
 uid=session?.user?.id||''
 const u=await one('select is_admin,role from users where id=$1 and is_approved and not must_change_password and auth_version=$2',[uid,session?.user?.authVersion||1])
 allow(uid&&u);owner=u.is_admin
 const a=await one('select duty,history,duties from nk_books3.staff where uid=$1 for share',[uid])
 duties=a?.duties||(a?[a.duty]:[])
 role=duties.includes(x.role)?x.role:duties[0]||'';history=!!a?.history
 }
 if(demo)duties=[role]
 if(x.op==='mine')return await done({duties,owner})
 const audit=(action:string)=>query('insert into nk_books3.audit(actor,action) values($1,$2)',[area+':'+uid,action])
 if(['staff','assign'].includes(x.op)){
 allow(owner&&!demo)
 if(x.op==='assign'){
 const next:string[]=x.duties
 allow(typeof x.target==='string'&&Array.isArray(next)&&next.length<=3&&next.every(r=>roles.includes(r))&&new Set(next).size===next.length&&typeof x.history==='boolean')
 await query("select pg_advisory_xact_lock(320164)")
 allow(await one('select id from users where id=$1 and is_approved and is_admin',[uid]))
 const target=await one('select id,is_admin from users where id=$1 and is_approved for update',[x.target])
 allow(target&&typeof x.site==='boolean'&&x.previousSite===target.is_admin,'管理權限已變更，請重新載入。')
 if(target.is_admin!==x.site){
 allow(x.target!==uid,'不能自行撤銷自己的管理權。請另一位網站管理員操作。')
 await query('update users set is_admin=$2,updated_at=now(),auth_version=auth_version+1 where id=$1',[x.target,x.site])
 }
 const current=await one('select * from nk_books3.staff where uid=$1 for update',[x.target])
 allow(JSON.stringify(x.previous)===JSON.stringify(current?.duties||(current?[current.duty]:[]))&&!!current?.history===x.past,'職務已變動，請重新載入再核對。')
 if(next.length)await query('insert into nk_books3.staff(uid,duty,history,duties) values($1,$2,$3,$4) on conflict(uid) do update set duty=excluded.duty,history=excluded.history,duties=excluded.duties',[x.target,next[0],x.history,next])
 else await query('delete from nk_books3.staff where uid=$1',[x.target])
 await audit(JSON.stringify([x.target,next,x.history,x.site]))
 return await done({ok:true})
 }
 const users=(await query("select u.id,u.name,u.email,u.is_admin as site,s.duty,s.history,coalesce(s.duties,array_remove(ARRAY[s.duty],null)) duties from users u left join nk_books3.staff s on u.id=s.uid where u.is_approved order by (u.id=$1) desc,s.duty nulls last,u.name",[uid])).rows
 return await done({users,uid})
 }
 if(!role&&x.op==='read')return await done({owner,role})
 allow(roles.includes(role))
 const actor=createHash('sha256').update(area+':'+uid).digest('hex')
 if(x.op==='accept35'){
 allow(x.role===role&&typeof x.m==='string'&&/^20\d\d-(0[1-9]|1[012])$/.test(x.m))
 const tag='驗收35 '+area+' '+x.m+' '
 if(x.result){
 allow(['手機','電腦'].includes(x.device)&&['自行完成','需要協助'].includes(x.result))
 allow((await one('select rev from nk_books3.books where area=$1 for update',[area]))?.rev===x.rev,'請先重新整理，核對最新版本。')
 await audit(tag+(role==='管理員'?'財務主管':role)+' '+x.device+' '+x.result+' 版本 '+x.rev)
 }
 const result=await query('select action,at from nk_books3.audit where left(action,length($1::text))=$1 order by at desc limit 12',[tag])
 return await done({checks:result.rows.map(row=>row.action.slice(tag.length)+'　'+new Date(row.at).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'}))})
 }
 if(x.op==='archive'){
 allow(!demo&&history&&Number.isInteger(x.id)&&x.id>=0&&x.id<=18&&Number.isInteger(x.part)&&x.part>=0)
 const chunk=await one('select payload,pieces from nk_books3.archive33 where doc=$1 and part=$2',[x.id,x.part])
 allow(chunk)
 if(!x.part)await audit('歷史帳查閱 #'+x.id)
 return await done({pieces:chunk.pieces,data:chunk.payload.toString('base64')})
 }
 if(x.op==='study'){
 const {track,pos,next}=x
 allow(x.role===role&&Number.isInteger(track)&&track>=0&&track<=2)
 const args=[track===0?actor+(x.sim?'-lab33':'-guided'):actor,role,track]
 if(next!==undefined){
 allow(Number.isInteger(pos)&&pos>=0&&pos<=[x.sim?18:6,18,12][track]&&(next===0||next===pos+1&&next<=[x.sim?18:6,18,12][track]))
 await query('insert into nk_books3.learning(actor,duty,track) values($1,$2,$3) on conflict do nothing',args)
 const changed=await one('update nk_books3.learning set pos=$4 where actor=$1 and duty=$2 and track=$3 and pos=$5 returning pos',[...args,next,pos])
 allow(changed,'另一裝置已更新進度，請重新開啟課程。')
 return await done(changed)
 }
 return await done(await one('select pos from nk_books3.learning where actor=$1 and duty=$2 and track=$3',args)||{pos:0})
 }
 const reading=x.op==='read'
 const ticket=typeof x.ticket==='string'&&/^[a-f0-9-]{36}$/.test(x.ticket)?x.ticket:''
 const proof='送出36 '+role+' '+ticket
 let b=await one('select * from nk_books3.books where area=$1'+(reading?'':' for update'),[area])
 if(!b){
 await query('insert into nk_books3.books(area,doc) values($1,$2) on conflict do nothing',[area,blank()])
 b=await one('select * from nk_books3.books where area=$1 for update',[area])
 }
 // Check the receipt under the same ledger lock used for all changes.
 if(ticket&&x.op==='receipt'){
 const hit=await one('select 1 from nk_books3.audit where actor=$1 and action=$2',[area+':'+uid,proof])
 return await done({received:!!hit,rev:b.rev})
 }
 if(!reading&&ticket)allow(!(await one('select 1 from nk_books3.audit where actor=$1 and action=$2',[area+':'+uid,proof])),'此筆已儲存，請重新整理。')
 if(reading&&x.rev===b.rev&&JSON.stringify(duties)===JSON.stringify(x.duties)&&role===x.role&&history===x.history&&owner===x.owner)return await done({same:true})
 if(x.op==='compare'||x.op==='verify'){
 allow(role==='管理員'&&!demo,'示範帳號不開放備份還原操作。')
 const copy=await one('select id,area,rev,doc,object_path from nk_books3.copies where area=$1 and id=$2',[area,x.copy])
 allow(copy)
 if(x.op==='verify'){await check32(db,copy);await audit('隔離還原驗證 '+copy.id);return await done({verified:true,remote:!!copy.object_path})}
 return await done({other:copy.doc})
 }
 if(!reading){
 allow(!x.role||role===x.role,"職務已變更，請重新整理。")
 allow(typeof x.op==='string'&&['save','remove','void','opening','approve','pay','reject','reconcile','close','snapshot','restore','issue','resolve','askOpen','reopen','mirror','reset','budget','assets','org','profile','docs'].includes(x.op))
 allow(x.rev===b.rev,'其他同工已更新，請按重新整理再核對。')
 let action=''
 if(x.op==='reset'){
 allow(owner&&!demo,'限網站管理員重置資料。')
 allow(x.confirm==='重置資料','請輸入「重置資料」確認。')
 await query("insert into nk_books3.copies(area,rev,doc,kind) select area,rev,doc,'重置前' from nk_books3.books where area=$1",[area])
 b.doc=blank();action='管理員重置資料（重置前副本已保存）'
 b.doc.events.unshift(new Date().toISOString()+' '+action)
 }else if(['snapshot','restore','mirror'].includes(x.op)){
 allow(role==='管理員'&&!demo,'示範帳號不開放備份還原操作。')
 if(x.op==='restore'){
 const copy=await one('select doc from nk_books3.copies where area=$1 and id=$2',[area,x.copy])
 allow(copy&&JSON.stringify(copy.doc.closed)===JSON.stringify(b.doc.closed),'不能還原至其他鎖帳階段。')
 b.doc=copy.doc;action='還原 #'+x.copy
 }else if(x.op==='mirror'){
 const copy=await one("insert into nk_books3.copies(area,rev,doc,kind) values($1,$2,$3,'手動') returning id,area,rev,doc",[area,b.rev,b.doc])
 await mirror32(db,copy);action='異地備份與隔離還原驗證'
 }else action='手動備份'
 b.doc.events.unshift(new Date().toISOString()+' '+action)
 }else{
 if(x.op==='save'&&x.entry){
 x.entry.digest=x.entry.picture?createHash('sha256').update(String(x.entry.picture)).digest('hex'):''
 }
 try{action=update(b.doc,role,x,randomUUID(),actor)}catch(e){allow(false,e instanceof Error?e.message:'請檢查資料')}
 }
 allow(Buffer.byteLength(JSON.stringify(b.doc))<3200000,"目前試用帳已達儲存上限，請縮小附件。")
 await query("insert into nk_books3.copies(area,rev,doc,kind) select area,rev,doc,$2 from nk_books3.books where area=$1",[area,x.op==='snapshot'?'手動':'異動前'])
 await query("delete from nk_books3.copies where area=$1 and kind='異動前' and id not in (select id from nk_books3.copies where area=$1 and kind='異動前' order by id desc limit 60)",[area])
 await query('update nk_books3.books set rev=rev+1,doc=$2 where area=$1',[area,b.doc]);b.rev++
 await audit(action)
 if(ticket)await audit(proof)
 }
 const copies=role==='管理員'&&reading?(await query('select id,at,rev,kind,checked_at,object_path is not null as remote from nk_books3.copies where area=$1 order by id desc limit 60',[area])).rows:undefined
 const course=reading&&x.rev===-1?(await one('select pos from nk_books3.learning where actor=$1 and duty=$2 and track=0',[actor+'-lab33',role]))?.pos||0:undefined
 return await done({course,actor,owner,duties,role,history,rev:b.rev,book:b.doc,copies})
 }catch(e){
 await db.query('rollback')
 const blocked=e instanceof Error&&e.message==='blocked'
 return res.status(blocked?403:503).json({error:blocked?error:'無法儲存，請重新整理後再確認。'})
 }finally{db.release()}
}
