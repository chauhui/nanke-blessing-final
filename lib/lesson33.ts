import {summary,unknown} from './accounts34'
import {blank,update,Book,Entry} from './books'
export type Task={role:string,tab:string,op:string,id:string,data:string,hint:string,button:string,fields:Record<string,any>}
export function tasks(phase:number){
 const cash='出納',ac='會計',boss='管理員',daily='日常作帳',review='收付與覆核',end='對帳與月結',back='備份與紀錄'
 const inc=[3600,4200,5400][phase],bank=[3000,3200,4100][phase],cost=[480,600,900][phase],left=inc-bank-cost
 const all:Task[]=[]
 const step=(role:string,tab:string,op:string,id:string,data:string,hint:string,button:string,fields:Record<string,any>={})=>all.push({role,tab,op,id,data,hint,button,fields})
 function save(id:string,type:string,day:string,amount:number,note:string,again=false){
 const date='2026-06-'+day
 const category=type==='請款'?(again?unknown:'5508-A'):type==='奉獻'?'4102-B':''
 const entry={date,type,via:'現金',amount,ref:id,note:summary(type,category,date,'現金'),category}
 step(cash,again?review:daily,'save',id,note+'　6 月 '+day+' 日　'+type+' '+amount+' 元　現金'+(again?'，模擬發票已補齊':''),again?'找到原單 C04 按修改，核對下方補來的發票，按「附上模擬發票」再送出。':'選「'+type+'」，入帳日期填 '+date+'，金額 '+amount+'，選現金。'+(id==='B02'?'轉帳不用選科目。':'依用途選「'+(id==='A01'?'主日奉獻':'文具用品')+'」。')+'將右上角的單號 '+id+' 填入原始憑證編號。摘要會自動產生，核對後送出。',again?'修改':'送出覆核',{entry})
 }
 const approve=(id:string,data:string)=>step(ac,review,'approve',id,data,'對照上方單據與列表的日期及金額，找到 '+id+'。'+(id==='C04'?'出納交給你確認分類，請選文具用品，填確認依據。':'')+'按「核准」。','核准',id==='C04'?{classification:'5508-A',reason:'核對文具發票'}:{})
 step(boss,'我的工作台','opening','','5 月底交接表　現金 0 元、一般銀行 0 元。','現金及銀行各輸入 0，按「儲存期初」。期初就是上月底留下的錢。','儲存期初',{cash:0,bank:0})
 save('A01','奉獻','01',inc,'A01')
 approve('A01','6 月 1 日　A01 主日奉獻清點單　兩人確認現金奉獻 '+inc+' 元')
 save('B02','轉帳','02',bank,'B02')
 approve('B02','6 月 2 日　B02 存款單　將奉獻中的 '+bank+' 元從現金存入一般銀行，沒有額外收入。')
 save('C04','請款','04',cost,'C04')
 step(ac,review,'reject','C04','6 月 4 日　C04 文具費 '+cost+' 元，缺發票。','按「退回」，原因填「請補發票」。出納應在原單補件。','退回',{reason:'請補發票'})
 save('C04','請款','04',cost,'C04 已補發票',true)
 approve('C04','6 月 4 日　模擬發票 C04　文具 '+cost+' 元，已補齊，無重複請款。')
 step(cash,review,'pay','C04','C04 核准後已付現金 '+cost+' 元，收據已簽收。','在 C04 旁按「確認付款」，只有已經實付才能按。','確認付款')
 step(cash,'帳務與報表','count','','6 月 30 日　手上實點現金 '+left+' 元，存摺 '+bank+' 元。','查看本月報表的現金欄，輸入盤點金額 '+left+'，交給會計。','交付盤點表',{amount:left})
 step(ac,end,'reconcile','','6 月 30 日　盤點現金 '+left+' 元。一般銀行本月只有一筆，6 月 2 日存入 '+bank+' 元，餘額 '+bank+' 元。建堂專戶沒有交易。','填入現金 '+left+'、銀行 '+bank+'。一般銀行明細貼上 2026-06-02,'+bank+','+bank+'，勾選已核對，再按確認對帳。','確認對帳',{cash:left,bank,normal:[['2026-06-02',bank,bank]],special:[],confirmed:true})
 step(ac,'帳務與報表','count','','6 月 30 日　覆核本月收入與文具費，交主管。','收入減掉文具費，餘絀應為 '+(inc-cost)+' 元。','交付月報',{amount:inc-cost})
 step(boss,'帳務與報表','count','','6 月 30 日　月報收入 '+inc+' 元、支出 '+cost+' 元。請核對餘絀。','查看本月餘絀，收入減支出為 '+(inc-cost)+' 元。','核對餘絀',{amount:inc-cost})
 step(boss,'帳務與報表','count','','盤點表現金 '+left+' 元。請與報表的現金欄比對。','輸入報表現金 '+left+'，不要加上銀行。','核實現金',{amount:left})
 step(boss,back,'snapshot','','會計已完成對帳。主管在結帳前須先留下副本。','按「立即備份」，本課只會建立模擬快照。','立即備份')
 step(boss,back,'verify','','確認剛才的副本能還原。','展開「查看試用帳快照」，選「驗證還原」。不必覆蓋原帳。','驗證還原')
 step(boss,end,'close','','月末核對　未處理 0 筆、差異 0 元，備份已檢查。','確認月份為 2026-06，按「鎖定本月」並確認。','鎖定本月')
 return all
}
export function applyLesson(b:Book,t:Task,fields:Record<string,any>){
 if(['snapshot','verify','count'].includes(t.op))return
 const x={m:'2026-06',op:t.op,id:t.op==='save'&&!b.rows.some(z=>z.id===t.id)?'':t.id,...fields}
 update(b,t.role,x as Parameters<typeof update>[2],t.id,t.role)
}
export function scenario(role:string,index:number){
 const phase=Math.floor(index/6),all=tasks(phase),steps=all.filter(v=>v.role===role)
 const t=steps[index%6],book=blank()
 for(const s of all){if(s===t)break;applyLesson(book,s,s.fields)}
 return {book,t,phase}
}
export function attempt(b:Book,t:Task,op:string,x:Record<string,any>){
 if(t.op!==op)throw Error('這一步尚未完成。請看單據，或按「看提示」。')
 const e:Entry=x.entry,a=t.fields.entry
 if(op==='save'){
 if(!e||e.type!==a.type)throw Error('請核對模擬單據的交易種類，存款要選轉帳。')
 if(e.date!==a.date)throw Error('入帳日期請照單據日期填寫。')
 if(e.via!==a.via)throw Error('請核對實際收付方式，這次是現金。')
 if(e.amount!==a.amount)throw Error('金額不符，請看單據的合計。')
 if(e.ref?.trim().toUpperCase()!==t.id)throw Error('請將單據右上角的單號填在原始憑證編號，不是摘要。')
 if(e.type!=='轉帳'&&e.category!==unknown&&e.category!==(t.id==='A01'?'4102-B':'5508-A'))throw Error('分類不符，請再讀單據用途，或交會計確認。')
 if(!!x.id!==t.data.includes('已補'))throw Error('請修改原單，不可新增重複請款。')
 if(x.id&&!x.attached)throw Error('請附上補來的模擬發票。')
 }
 if(op==='approve'&&t.id!=='B02'&&x.classification!==(t.id==='A01'?'4102-B':'5508-A'))throw Error('請依單據用途確認科目。')
 if(['reject','approve','pay'].includes(op)&&x.id!==t.id)throw Error('請選取 '+t.id)
 if(op==='reject'&&!x.reason?.includes('發票'))throw Error('請寫明缺少發票，出納才知道要補什麼。')
 if(op==='opening'&&(x.cash!==0||x.bank!==0||x.initial))throw Error('請核對交接表，現金與銀行都從 0 元開始。')
 if(op==='count'&&x.amount!==t.fields.amount)throw Error('請重新核對報表上的金額。')
 const copy=structuredClone(b)
 applyLesson(copy,t,x)
 if(op==='close'&&!copy.closed.includes('2026-06'))throw Error('未完成鎖帳')
 return copy
}