import {useEffect,useState} from 'react'
import {guides,lessons} from '@/lib/training292'
import {call} from './BookTools'
import s from '@/styles/Books.module.css'

type Step={
 page:string; title:string; slip:string; evidence:string; action:string
 amount?:number; field?:string; choices?:string[]; right?:string
 submit:string; hint:string; why:string; result:string
}
const courses:Record<string,Step[]>={
 出納:[
 {page:'日常作帳',title:'把收到的奉獻記下來',slip:'6 月 1 日　清點單 A01',evidence:'兩位同工清點完成　現金奉獻 3,600 元',action:'把清點單上的金額填到下方，按「送出覆核」交給會計檢查。',field:'奉獻金額（元）',amount:3600,submit:'送出覆核',hint:'在金額欄輸入 3600，再按下方綠色按鈕。',why:'請照清點單填入 3600，先不要扣掉準備存銀行的錢。',result:'A01 已送給會計。「待覆核」就是等另一位同工檢查，不必再登一次。'},
 {page:'日常作帳',title:'把一部分現金存進銀行',slip:'6 月 2 日　存款單 B02',evidence:'會計已核准 A01。出納拿其中 3,000 元存進一般銀行。',action:'選擇這筆錢的移動方式，依存款單填金額，再交會計。',choices:['奉獻','轉帳','支出'],right:'轉帳',field:'從現金轉出（元）',amount:3000,submit:'送出覆核',hint:'這筆錢本來就屬於教會。選「轉帳」，填 3000。',why:'請選轉帳並填 3000。存款只改變錢放在哪裡，不能再算一次奉獻。',result:'會計已核准。手上剩 600 元，銀行有 3,000 元。'},
 {page:'日常作帳',title:'收到一張還沒付款的單子',slip:'6 月 4 日　文具請款 C04',evidence:'文具費 480 元　尚未付款　發票未附',action:'這張單子要先請會計檢查。選擇作帳方式，再送出。',choices:['支出','請款'],right:'請款',submit:'送出覆核',hint:'「請款」表示要申請付款。「支出」表示已經付了。',why:'還沒付錢，選「請款」。先別從手上拿出 480 元。',result:'會計看到缺少發票，已退回 C04，請你補件。'},
 {page:'收付與覆核',title:'補上漏掉的發票',slip:'6 月 4 日　C04 已退回',evidence:'退回原因「請補發票」　已找到模擬發票 480 元',action:'選擇要從哪裡補上發票。這一步用上方的模擬發票練習。',choices:['新增一筆請款','修改原單 C04'],right:'修改原單 C04',submit:'補件並送出覆核',hint:'在「收付與覆核」找到 C04，按「修改」，附上憑證再送審。',why:'新增一張可能重複付款。請修改原單 C04。',result:'C04 已補件，會計重新核准，現在顯示「待付款」。'},
 {page:'收付與覆核',title:'付過錢，再記錄付款',slip:'6 月 5 日　C04 待付款',evidence:'會計已核准。你已交付現金 480 元，並取得簽收。',action:'這次已經付完錢。請在原單按「確認付款」。',submit:'確認付款',hint:'只有已實際交付現金或轉帳成功，才能按確認付款。',why:'',result:'文具費 480 元已記入支出。現金從 600 元減到 120 元。'},
 {page:'帳務與報表',title:'月底數一次手上的現金',slip:'6 月 30 日　零用金盤點表',evidence:'100 元鈔票 1 張，10 元硬幣 2 枚。',action:'把實際數到的現金加起來，填好交會計核對。',field:'實點現金（元）',amount:120,submit:'核對盤點表',hint:'100 ＋ 10 ＋ 10 ＝ 120。',why:'只算手上的鈔票與硬幣，不要把銀行存款加進來。',result:'實點 120 元，與帳面相同。把盤點表、存款單和憑證交給會計。'}],
 會計:[
 {page:'收付與覆核',title:'核對出納送來的奉獻',slip:'6 月 1 日　清點單 A01',evidence:'兩人簽名的清點單 3,600 元　出納登記現金奉獻 3,600 元',action:'比對兩個金額。相同而且資料完整就按「核准」，不同就退回。',choices:['核准','退回'],right:'核准',submit:'確認處理',hint:'兩邊都是 3,600 元，而且有兩人確認，選「核准」。',why:'清點單與登記相同，這筆可以核准。',result:'A01 已入帳，現金增加 3,600 元。'},
 {page:'收付與覆核',title:'檢查現金存銀行的紀錄',slip:'6 月 2 日　存款單 B02',evidence:'銀行存入 3,000 元　出納登記「現金轉銀行」3,000 元',action:'確認出納有沒有多算一筆收入。',choices:['退回，要求再記收入','核准轉帳'],right:'核准轉帳',submit:'確認處理',hint:'這 3,000 元來自昨天清點的奉獻，收入已經記過。',why:'選核准轉帳。重記收入會讓奉獻多出 3,000 元。',result:'銀行 3,000 元，現金 600 元，總收入仍是 3,600 元。'},
 {page:'收付與覆核',title:'請款缺發票怎麼辦？',slip:'6 月 4 日　文具請款 C04',evidence:'請款金額 480 元　附件 0 張',action:'會計還看不到發票，請選擇如何處理。',choices:['核准','退回，請補發票'],right:'退回，請補發票',submit:'確認處理',hint:'在原單按「退回」，填寫「請補發票」。',why:'沒有憑證不能核實。請退回請出納補件。',result:'出納收到原因，可以修改原單，不用新開請款。'},
 {page:'收付與覆核',title:'重新檢查補件',slip:'6 月 4 日　C04 已補件',evidence:'模擬發票　文具 480 元　原請款 480 元　查無重複',action:'資料齊全後，請讓出納知道可以付款。',choices:['核准','代出納確認付款'],right:'核准',submit:'確認處理',hint:'會計負責核准，出納付完才按確認付款。',why:'會計不能替出納證明已經付款。請選核准。',result:'出納隔天已付款 480 元，現金剩 120 元。'},
 {page:'對帳與月結',title:'把存摺和帳本放在一起比',slip:'6 月 30 日　一般銀行存摺',evidence:'本月只有 6 月 2 日存入 3,000 元。帳上同日入款 3,000 元。存摺餘額 3,000 元。',action:'填存摺最後一行的餘額。手上的現金 120 元另外核對。',field:'一般銀行餘額（元）',amount:3000,submit:'確認對帳',hint:'存摺最後一行是 3000，這格只填銀行的錢。',why:'現金和銀行要分開。一般銀行餘額是 3,000 元。',result:'銀行與現金都相符。實際作帳也要逐筆核對日期、金額和餘額。'},
 {page:'帳務與報表',title:'算本月收進來減掉花出去的錢',slip:'6 月 30 日　收支表',evidence:'奉獻收入 3,600 元　文具費 480 元',action:'把收入減掉支出，填入本月剩下的錢。報表把它叫作「餘絀」。',field:'本月餘絀（元）',amount:3120,submit:'核對月報',hint:'3,600 − 480 ＝ 3,120。',why:'轉存銀行的 3,000 元沒有花掉，不能扣除。',result:'本月餘絀 3,120 元。請交財務主管檢查並鎖帳。'}],
 管理員:[
 {page:'我的工作台',title:'確認這個月從多少錢開始',slip:'6 月 1 日　上月交接表',evidence:'現金 0 元　一般銀行 0 元　本月尚未登記任何交易',action:'「期初」就是一開始有多少錢。請照交接表核對現金，不要把今天的奉獻加進去。',field:'期初現金（元）',amount:0,submit:'確認期初',hint:'交接表寫現金 0 元，請輸入 0。',why:'期初只看上月底留下的錢，這次是 0 元。',result:'期初已確認。接下來由出納登記，會計負責核准。'},
 {page:'收付與覆核',title:'確認有另一個人檢查',slip:'6 月 4 日　文具請款 C04',evidence:'請款 480 元　出納已送出　會計退回，請補發票',action:'先確認這張退件應交給誰。',choices:['請出納補原單','直接讓出納付款'],right:'請出納補原單',submit:'確認交接',hint:'會計還沒核准，先請出納補件。',why:'缺發票的單據不能先付款。',result:'出納補件，會計核准，出納付款。三個動作都留有紀錄。'},
 {page:'帳務與報表',title:'看出兩份報表的差異',slip:'6 月 30 日　月報初稿',evidence:'已核准發票 480 元　系統支出 480 元　事務所初稿 840 元',action:'先把兩份支出數字比較，再決定能不能結帳。',choices:['可以結帳','請會計查差額'],right:'請會計查差額',submit:'確認處理',hint:'840 元和 480 元相差 360 元。先查明哪裡有誤。',why:'兩份支出相差 360 元，現在不能鎖帳。',result:'會計已查證，事務所更正為 480 元。兩份支出相符。'},
 {page:'對帳與月結',title:'核對月底還有多少錢',slip:'6 月 30 日　會計交接表',evidence:'現金 120 元　一般銀行 3,000 元　沒有其他帳戶',action:'將現金和銀行相加，確認帳上合計。',field:'現金加銀行（元）',amount:3120,submit:'核對合計',hint:'120 ＋ 3,000 ＝ 3,120。',why:'兩個地方的錢都要算，合計 3,120 元。',result:'實點和存摺與帳上相符。會計已完成對帳。'},
 {page:'備份與紀錄',title:'先確定備份能讀回來',slip:'6 月 30 日　試用帳快照',evidence:'已建立加密異地副本　等待檢查',action:'選擇只檢查副本、不會覆蓋現在帳本的操作。',choices:['還原到舊版本','驗證還原'],right:'驗證還原',submit:'確認操作',hint:'「驗證還原」會在獨立空間比對資料。',why:'直接還原會取代現在的資料。這次只需驗證。',result:'模擬副本比對通過。實際操作請在「備份與紀錄」確認驗證結果。'},
 {page:'對帳與月結',title:'完成六月結帳',slip:'6 月 30 日　結帳清單',evidence:'待處理 0 筆　差異 0 元　會計已對帳　備份已驗證',action:'確認月份和清單，按「鎖定本月」。鎖定後不能直接再改六月的交易。',submit:'鎖定本月',hint:'實際結帳前先看清楚月份，由會計對帳、財務主管鎖帳。',why:'',result:'六月模擬結帳完成。日後若須更正，由會計說明原因申請重開，主管核准。'}]
}

const tracks=['六步基礎練習','新手 18 步','全年練習']
export default function Learning({role,demo,go,training}:{role:string,demo:boolean,go:(t:string)=>void,training?:()=>void}){
 const chief=role==='管理員',name=chief?'財務主管':role
 const guide=guides.find(v=>v[0]===(chief?'主管':role))!
 const [track,choose]=useState(0),[pos,set]=useState<number|null>(null),[val,fill]=useState(''),[msg,say]=useState(''),[busy,wait]=useState(false)
 const [choice,pick]=useState(''),[result,show]=useState(''),[help,tell]=useState(false),[catalog,list]=useState(true)
 const count=[6,18,12][track]
 const i=pos??0,start=10000+i*1500,step=courses[role][i]
 const [question,answer,hint]=track===0?['',step?.amount,step?.why]:track===1?[lessons[i]?.[0],lessons[i]?.[1],'核對題目中的數字，注意尚未支付的款項。']:['月初 '+start+' 元，收入 2,500 元，支出 1,000 元。月底剩多少？',start+1500,'期初加收入，再減支出。']
 function clear(){say('');fill('');show('');pick('');tell(false)}
 useEffect(()=>{
 let active=true
 set(null);say('');fill('')
 call(demo,{op:'study',role,track}).then(r=>{if(active){if(r.error)say(r.error);else set(r.pos)}}).catch(()=>{if(active)say('讀取進度失敗，請重新整理。')})
 return()=>{active=false}
 },[demo,role,track])
 async function submit(reset=false){
 if(!reset&&(track===0&&step.right&&choice!==step.right||answer!==undefined&&(!val.trim()||Number(val.replace(/[,，]/g,''))!==answer))){say(hint||'請再核對一次。');return}
 wait(true)
 try{
 const r=await call(demo,{op:'study',role,track,pos,next:reset?0:i+1})
 if(r.error){say(r.error);return}
 set(r.pos);clear();if(!reset&&track===0)show(step.result);else if(!reset)say('答對了，進度已儲存。')
 }catch{say('未確認儲存，請重新載入進度。')}finally{wait(false)}
 }

 const button=(t:string,fn:()=>void)=><button disabled={busy} onClick={fn} className={s.active}>{t}</button>
 const amount=(label:string)=><label style={{maxWidth:350,fontWeight:600}}>{label}<input autoComplete="off" inputMode="numeric" value={val} placeholder="請輸入數字" onChange={e=>{fill(e.target.value);say('')}}/></label>
 if(catalog)return <article><h2>{name}補充教材</h2><p>這些練習可自由選用。按返回回到實境教學。</p>
 {tracks.map((v,k)=><p key={v} style={{marginTop:12}}><button onClick={()=>{clear();if(k!==track)set(null);choose(k);list(false)}}>{v}</button>　{['模擬六月從第一筆到月底','練習看懂單據和金額','練習每月收支計算'][k]}</p>)}
 <details><summary>{name}同工指南</summary>{guide.slice(1).map((v,k)=><p key={k}>{k+1}．{v}</p>)}</details>
 <details><summary>多人練習</summary>{training?<button onClick={training}>進入共同練習</button>:<a href="/member/finance/">進入已綁定的練習室</a>}</details>
 </article>
 return <div style={{maxWidth:760,margin:'auto'}}>
 <div className={s.row} style={{justifyContent:'space-between'}}><strong>{name}　／　{tracks[track]}</strong>{i>0&&i<count&&<button disabled={busy} onClick={()=>{if(confirm("只從頭開始這一課？"))void submit(true)}}>從頭開始</button>}<button disabled={busy} onClick={()=>list(true)}>補充教材</button></div>
 <article style={{padding:'clamp(16px,4vw,36px)'}}>
 <small>個人模擬　·　只保存進度，不會改到共用帳</small>
 {pos!==null&&<><div style={{display:'flex',gap:4,margin:'12px 0 20px'}} aria-label={'已完成 '+i+' 步'}>{Array.from({length:count},(_,n)=><span key={n} style={{height:6,flex:1,borderRadius:4,background:n<i?'#315744':n===i?'#c27d42':'#e7e1d5'}}/>)}</div>
 {result?<div role="status"><h2>第 {i} 步完成</h2><p style={{marginBottom:20}}>{result}</p>{button(i===count?'看學習結果':'下一步　'+step.title,()=>show(''))}</div>:
 i>=count?<><h2>完成 {count} / {count}　{name}練習</h2><p>已保存進度。{track===0?'你可以回工作台，和同工用模擬資料一起練習。':'可從補充教材選其他課程。'}</p>
 <div className={s.row} style={{marginTop:18}}>{button('回到我的工作台',()=>go('我的工作台'))}<button disabled={busy} onClick={()=>{if(confirm('重新開始這一課？'))void submit(true)}}>再做一次</button></div></>:
 track===0?<><small>第 {i+1} / 6 步　·　{step.page}</small><h2>{step.title}</h2>
 <div style={{background:'#f4f0e7',padding:'14px 18px',borderLeft:'4px solid #b37843',borderRadius:6,margin:'12px 0'}}><strong>{step.slip}</strong><p>{step.evidence}</p></div>
 <p style={{marginBottom:14}}>{step.action}</p>
 {step.choices&&<div className={s.row} style={{marginBottom:14}}>{step.choices.map(v=><button key={v} disabled={busy} aria-pressed={choice===v} className={choice===v?s.active:''} onClick={()=>{pick(v);say('')}}>{v}</button>)}</div>}
 {step.field&&amount(step.field)}
 {help&&<p className={s.notice}>{step.hint}</p>}
 <p role="alert" style={{color:'#983e20',marginTop:8}}>{msg}</p>
 <div className={s.row} style={{marginTop:16}}>{button(step.submit,()=>submit())}<button onClick={()=>tell(!help)}>{help?'收起提示':'我不知道怎麼做'}</button></div></>:
 <><small>第 {i+1} / {count} {track===2?'月':'題'}</small><h2>{question}</h2>{amount('答案（元）')}<p role="status">{msg}</p><div style={{marginTop:16}}>{button('送出答案',()=>submit())}</div></>}
 </>}
 {pos===null&&(msg?<p role="alert">{msg}　<button onClick={()=>location.reload()}>重新載入</button></p>:<p>正在讀取進度…</p>)}
 </article></div>
}
