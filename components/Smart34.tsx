import {Suggest} from './Help35'
import {useState} from 'react'
import type {Entry} from '@/lib/books'
import type {Task} from '@/lib/lesson33'
import {options,display,unknown,summary} from '@/lib/accounts34'
import s from '@/styles/Books.module.css'

export function Slip({task:t,phase}:{task:Task,phase:number}){
 const id=t.id
 if(!id)return <h2>{t.data}</h2>
 const offering=id==='A01',deposit=id==='B02',replaced=t.data.includes('已補')||t.op==='pay'
 const amount=(offering?[3600,4200,5400]:deposit?[3000,3200,4100]:[480,600,900])[phase]
 const title=offering?'主日奉獻清點單':deposit?'一般銀行存款單':'文具費請款單'
 return <section style={{background:'#f7f3e9',border:'1px dashed #997040',borderRadius:12,padding:'14px 18px',margin:'10px 0'}}>
 <div className={s.row} style={{justifyContent:'space-between'}}><b>南科福氣教會　／　{title}</b><b style={{color:'#904419'}}>單號 {id}</b></div>
 <p>單據日期　2026-06-{offering?'01':deposit?'02':'04'}　　合計　<b>{amount.toLocaleString()} 元</b></p>
 <p>{offering?'用途　主日奉獻　／　現金　／　清點人甲、乙已複點':deposit?'用途　現金存入一般銀行　／　存款人甲　／　銀行已收款':'用途　文具用品（筆記本及原子筆）　／　申請人丙　／　現金'}</p>
 {!offering&&!deposit&&<p>{replaced?'模擬發票　練習文具行　單號 FA-0604　文具合計 '+amount+' 元':'尚未付款　／　發票待補'}{t.op==='pay'?'　已交付現金並簽收':replaced?'　尚未付款':''}</p>}
 <small>教學模擬單據，非真實憑證</small>
 </section>
}

export function Category({e,change}:{e:Entry,change:(v:Partial<Entry>)=>void}){
 const items=options(e.type)
 if(!items.length)return null
 return <><label>科目分類（必選）<select aria-label="科目分類" value={items.includes(e.category)||e.category===unknown?e.category:''} onChange={v=>change({category:v.target.value})}>
 <option value="">依單據用途選擇</option>{items.map(k=><option value={k} key={k}>{display(k)}</option>)}<option value={unknown}>不確定，交會計確認</option></select>
 <span>{['5400-B','5401-A','5550-A','5550-B','5536','5536-A','5538-A','5538-E','5620-A','5620-B'].includes(e.category)?'歷史帳有相近科目，沒有明確依據時請交會計確認。':e.category===unknown?'請在摘要寫清用途，會計確認後才能入帳。':e.type==='奉獻'?'看清點單上的奉獻類別，沒有註明請交會計確認。':'依用途選擇。遇到相似名稱或找不到適合科目，請交會計確認。'}</span></label><Suggest key={e.type+e.id} e={e} change={change}/></>
}

export function Approval({e,send,busy}:{e:Entry,send:(v:object)=>void,busy:boolean}){
 const items=options(e.type)
 const [code,pick]=useState(items.includes(e.category)?e.category:''),[why,type]=useState('')
 const fix=items.length>0&&code!==e.category
 return <div>{items.length>0&&<><label>會計確認科目（必選）<select aria-label="會計確認科目" value={code} onChange={v=>pick(v.target.value)}><option value="">請依單據選定，或退回補件</option>{items.map(k=><option value={k} key={k}>{display(k)}</option>)}</select></label>
 {fix&&code&&<label>確認依據（必填，會保留變更紀錄）<small>寫一句你憑什麼定這個科目，例如「依原始憑證品項為文具用品」。</small><input aria-label="確認依據" value={why} maxLength={80} onChange={v=>type(v.target.value)} placeholder="例如依發票品項，屬文具用品"/></label>}
 {(!code||fix&&!why.trim())&&<p>核准前請選定科目，變更時補上依據。單據不足請退回。</p>}</>}
 <button disabled={busy||!!items.length&&(!code||fix&&!why.trim())} className={s.active} onClick={()=>send({id:e.id,classification:code,reason:why.trim()})}>核准</button></div>
}

export function Submission({e,lab,attached,send,disabled,clear,expected,rows}:{e:Entry,lab:boolean,attached:boolean,send:(v:Entry)=>void,disabled:boolean,clear:()=>void,expected?:Task,rows:Entry[]}){
 const [preview,show]=useState(false)
 const [tried,check]=useState(false)
 const [signature,remember]=useState('')
 const value={...e,note:e.note.trim()||summary(e.type,e.category,e.date,e.via,e.dest)}
 const sign=JSON.stringify(e)+attached
 const opts=options(e.type),errors:string[]=[],sample=expected?.op==='save'?expected.fields.entry:null
 if(!e.date||sample&&e.date!==sample.date)errors.push('入帳日期請照單據日期填寫。')
 if(sample&&sample.type!==e.type)errors.push('種類不符。請分辨是收到奉獻、存入銀行或尚未付款的請款。')
 if(!Number.isSafeInteger(e.amount)||e.amount<=0||sample&&sample.amount!==e.amount)errors.push('金額請照單據合計填入正整數。')
 if(sample&&e.via!==sample.via)errors.push('收付方式請選現金。存款要看錢從哪裡轉出。')
 if(opts.length&&e.category!==unknown&&!opts.includes(e.category))errors.push('請選科目分類，不確定時可交會計確認。')
 if(sample&&opts.length&&e.category&&e.category!==unknown&&e.category!==(expected?.id==='A01'?'4102-B':'5508-A'))errors.push('分類和用途不同，請重新看單據上的用途。')
 if(sample&&e.ref?.trim().toUpperCase()!==expected?.id)errors.push('請把單據上的單號填入原始憑證編號。')
 if(sample&&e.id&&!attached)errors.push('先按「附上模擬發票」。')
 if(e.ref?.trim()&&rows.some(z=>z.id!==e.id&&z.ref===e.ref?.trim().toUpperCase()))errors.push('憑證編號已使用。請查原單，避免重複登記。')
 if(e.category===unknown&&!sample&&(!e.note.trim()||e.note===summary(e.type,e.category,e.date,e.via,e.dest)))errors.push('請在摘要寫明用途，方便會計判斷。')
 const n=e.amount.toLocaleString()+' 元'
 const effect:Record<string,string>={奉獻:e.via+'增加 '+n,收入:e.via+'增加 '+n,支出:e.via+'減少 '+n,請款:'目前不扣款。核准且實際付款後，出納再確認付款。',轉帳:e.via+'減少 '+n+'，'+(e.via==='現金'?'銀行':'現金')+'增加相同金額，收入不變。',同工代墊:'教會尚未付錢，記下待歸還金額。',歸還代墊:'歸還同工代墊款，待還金額減少。',預支核銷:'用憑證結清預支，不再付一次錢。',退回預支:'收回預支付款，待結金額減少。',零用金撥補:'銀行減少 '+n+'，零用金增加相同金額。',預支款:'先付款，日後須補單據或退回餘款。',小組預支:'先交小組使用，日後須辦理核銷。',慈惠借款:'款項借出，後續須追蹤收回。',收回借款:'收回借款，不重複記收入。'}
 return <section>{(tried||e.amount>0||e.ref)&&errors.length>0&&<div role="alert" className={s.notice}>{errors.map(v=><p key={v}>{v}</p>)}</div>}
 {preview&&sign===signature&&!errors.length?<div className={s.notice}><h2>送出前再看一次</h2><p>{e.date}　{e.type}　{n}　{display(e.category)}</p><p>原始憑證　{e.ref||'無單號'}　／　摘要　{value.note}</p><p>{effect[e.type]||'請逐行確認科目及借貸金額。'}</p><p>{lab?'個人練習，由系統模擬會計接手。':'送出後由其他同工覆核，尚未核准前不會入帳。'}</p>
 <button onClick={()=>show(false)}>返回修改</button>　<button className={s.active} disabled={disabled} onClick={()=>{show(false);send(value)}}>確認送出</button></div>:
 <><button className={s.active} disabled={disabled} onClick={()=>{check(true);remember(sign);show(true)}}>送出覆核</button>　<button onClick={()=>{check(false);clear()}}>清空</button></>}</section>
}

const pack=[
 ['01','A01','主日奉獻清點單','奉獻','現金','主日奉獻',3600,'清點甲、乙複點完成'],
 ['02','B02','一般銀行存款單','轉帳','現金','現金存銀行',3000,'已存入一般銀行'],
 ['04','C04','文具行請款單','請款','現金','文具用品',480,'尚未付款，缺發票。請退回補件'],
 ['10','D10','郵局收據','支出','銀行','郵電費',120,'已扣款，掛號郵資'],
 ['14','E14','奉獻清點單','奉獻','現金','十一奉獻',2300,'清點甲、乙複點完成'],
 ['18','F18','一般銀行存款單','轉帳','現金','現金存銀行',1800,'存入現金，不再認列奉獻'],
 ['21','G21','銀行入帳通知','收入','銀行','利息收入',25,'存款利息'],
 ['25','H25','文具店收據','支出','現金','文具用品',200,'已付，購買紙張'],
 ['30','J30','匯款通知','奉獻','銀行','慈惠關懷奉獻',800,'匯款註明慈惠關懷']
] as const
export function Pack({month,attach}:{month:string,attach?:()=>void}){
 const [i,select]=useState(0)
 const [day,id,title,type,via,item,n,comment]=pack[i]
 return <details><summary>三人合練單據包（六月，供獨立驗收）</summary>
 <p>請三人先選同一空白的六月，期初皆為零。這是共用試用帳，以下單據由你們自行登記及交接。非六月請勿套用。</p>
 <div className={s.row}>{pack.map((t,k)=><button key={k} className={i===k?s.active:''} onClick={()=>select(k)}>{t[1]}</button>)}</div>
 <section data-paper="shared" style={{margin:'14px 0',padding:16,background:'#f5efe2',borderLeft:'4px solid #99632c'}}>
 <small>教學用　／　南科福氣教會</small>
 <h2>{title}　單號 {id}</h2><p>單據日期　{month.endsWith('-06')?month:'2026-06'}-{day}　合計　{n.toLocaleString()} 元</p>
 <p>種類　{type}　／　{type==='轉帳'?'轉出':'收付'}　{via}　／　用途　{item}</p><p>{comment}</p></section>
 {id==='C04'&&<details><summary>退回後才開啟 · 補來的模擬發票</summary><div data-invoice="C04" style={{background:'white',padding:16}}><b>練習文具行　FA-0604</b><p>6 月 4 日　筆記本 4 本 × 120 元</p><p>總額 480 元　／　原請款 C04　教學模擬</p></div><p>會計退回 C04 後，由出納按下方按鈕開啟原單，核對發票後再送出覆核。核准後模擬付現並按確認付款。</p>{attach?<button onClick={attach}>附上模擬發票並修改原單</button>:<p>僅出納收到 C04 退回單後可補件。</p>}</details>}
 <details><summary>月底盤點表與銀行明細</summary><p>零用金實點　420 元。一般銀行期末　5,505 元。建堂專戶本月無交易及餘額。</p>
 <pre style={{whiteSpace:'pre-wrap'}}>{['02,3000,3000','10,-120,2880','18,1800,4680','21,25,4705','30,800,5505'].map(v=>(month.endsWith('-06')?month:'2026-06')+'-'+v).join('\n')}</pre></details>
 <details><summary>交接與核對答案</summary><p>出納逐筆送審，會計依原單核准或退回。出納完成付款，會計對帳，主管核對收支、驗證備份後鎖帳。收入 6,725 元，支出 800 元，餘絀 5,925 元。這是虛構案例，與歷史帳無關。</p></details></details>
}
