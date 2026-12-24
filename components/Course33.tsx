import {useState,useEffect} from 'react'
import {call} from './BookTools'
import {label} from './FinanceRoles'
import s from '@/styles/Books.module.css'
export type Lab={role:string,pos:number,restart:()=>void,advance:()=>void,finish:()=>Promise<void>,leave:()=>void}
export function Course({role,demo,start,leave,extras}:{role:string,demo:boolean,start:(v:number)=>void,leave:()=>void,extras:()=>void}){
 const [pos,set]=useState<number>(),[msg,say]=useState('')
 useEffect(()=>{let here=true;call(demo,{op:'study',role,track:0,sim:true}).then(r=>{if(here){if(r.error)say(r.error);else set(r.pos)}}).catch(()=>say('無法讀取進度，請重新整理。'));return()=>{here=false}},[role,demo])
 const [busy,wait]=useState(false)
 async function restart(){
 if(!confirm('只重設自己目前職務的實境教學，回到第一階段第一步？共用帳不受影響。'))return
 wait(true)
 try{const r=await call(demo,{op:'study',role,track:0,sim:true,pos,next:0});if(r.error)say(r.error);else{set(0);if(level<3)start(0)}}catch{say('未確認重設，請重新開啟課程。')}finally{wait(false)}
 }
 const names=['跟著提示做','需要時再看提示','獨立完成一個月','三位同工共同練習']
 const level=Math.floor((pos||0)/6)
 return <article><small>{label(role)}實境教學　／　第 {level+1} 階段</small>
 <h2>{names[level]}</h2>
 <p>{['先用六月的模擬單據，在平常作帳的畫面跟著操作。系統會代替另外兩位同工接手，你只要完成自己的六個任務。','換一組金額自己操作。卡住時按「看提示」。','請根據單據自己找功能。需要時可看操作示範，再回到這一步。','個人練習已完成。請三位同工登入同一個試用區，使用不同帳號，依下方交接表一起做。'][level]}</p>
 {level<3?<><p>個人練習不會寫入共用帳。進度自動保存，離開後可繼續。</p><button className={s.active} disabled={busy||pos===undefined} onClick={()=>start(pos!)}>{pos===undefined?'讀取中…':pos%6?'繼續第 '+(pos%6+1)+' 步':'開始實境練習'}</button>{!!pos&&<button disabled={busy} onClick={restart}>從頭開始</button>}</>:<>
 <p>進入共用試用帳，三人選擇相同且空白的六月，展開「三人合練單據包」。出納按照九張單據依序送單，會計核對原單，主管負責期初、備份和鎖帳。若試用帳已有資料，請勿重設或覆蓋。</p>
 <button className={s.active} onClick={leave}>進入共用試用帳</button>　<button disabled={busy} onClick={restart}>重新練習</button></>}
 <p role="status">{msg}</p><p style={{marginTop:18}}><button onClick={extras}>補充教材與同工指南</button></p></article>
}
