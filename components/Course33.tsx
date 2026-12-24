import {useState,useEffect} from 'react'
import {call} from './BookTools'
import {label} from './FinanceRoles'
import s from '@/styles/Books.module.css'
export type Lab={role:string,pos:number,advance:()=>void,finish:()=>Promise<void>,leave:()=>void}
export function Course({role,demo,start,leave,extras}:{role:string,demo:boolean,start:(v:number)=>void,leave:()=>void,extras:()=>void}){
 const [pos,set]=useState<number>(),[msg,say]=useState('')
 useEffect(()=>{let here=true;call(demo,{op:'study',role,track:0,sim:true}).then(r=>{if(here){if(r.error)say(r.error);else set(r.pos)}}).catch(()=>say('無法讀取進度，請重新整理。'));return()=>{here=false}},[role,demo])
 const names=['跟著提示做','需要時再看提示','獨立完成一個月','三位同工共同練習']
 const level=Math.floor((pos||0)/6)
 return <article><small>{label(role)}實境教學　／　第 {level+1} 階段</small>
 <h2>{names[level]}</h2>
 <p>{['先用六月的模擬單據，在平常作帳的畫面跟著操作。系統會代替另外兩位同工接手，你只要完成自己的六個任務。','換一組金額自己操作。卡住時按「看提示」。','請根據單據自己找功能。需要時可看操作示範，再回到這一步。','個人練習已完成。請三位同工登入同一個試用區，使用不同帳號，依下方交接表一起做。'][level]}</p>
 {level<3?<><p>個人練習不會寫入共用帳。進度自動保存，離開後可繼續。</p><button className={s.active} disabled={pos===undefined} onClick={()=>start(pos!)}>{pos===undefined?'讀取中…':pos%6?'繼續第 '+(pos%6+1)+' 步':'開始實境練習'}</button></>:<>
 <p>財務主管選空白月份，核對期初為零。出納 1 日登記現金奉獻 A01 3,600 元，2 日轉存 B02 3,000 元，4 日送出 C04 文具請款 480 元。會計逐筆覆核，退回 C04 補發票，出納修改原單後重送。會計核准後出納確認付款。</p>
 <p>月底現金 120 元，銀行 3,000 元。會計核對 2 日存入 3,000 元，完成對帳。主管核對餘絀 3,120 元，備份並驗證後鎖帳。若期初或交易不同，先查明，請勿覆蓋原帳。</p>
 <button className={s.active} onClick={leave}>進入共用試用帳</button>　<button onClick={async()=>{if(confirm('只重設自己的實境練習進度？')){const r=await call(demo,{op:'study',role,track:0,sim:true,pos,next:0});if(r.error)say(r.error);else set(0)}}}>重新練習</button></>}
 <p role="status">{msg}</p><p style={{marginTop:18}}><button onClick={extras}>課程目錄與同工指南</button></p></article>
}
