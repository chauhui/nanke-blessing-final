// Names checked against the 113–115 statements. No transaction data.
export const subjects:Record<string,string>={
 '4102-B':'主日奉獻','4102-A':'十一奉獻','4102-C':'慈惠關懷奉獻','4102-D':'指定特別奉獻','4102-E':'其他奉獻',
 '7040':'利息收入','5508-A':'文具用品','5506-A':'租金支出','5514-A':'郵電費','5550-A':'交通費 A','5550-B':'交通費 B',
 '5522':'保險費','5536':'雜項購置（113 年）','5536-A':'雜項購置 A','5538-A':'訓練費 A','5538-E':'訓練費 E','5545-A':'勞務費','5400-A':'薪資支出 A','5400-B':'薪資支出 B','5401-A':'薪資支出 B（另一代碼）','5620-A':'其他費用 A','5620-B':'其他費用 B','6120':'捐贈','6570':'提撥基金'
}
export const unknown='待會計確認'
export function options(type:string){
 const prefix=type==='奉獻'?/^4102-/:type==='收入'?/^7/:['支出','請款','同工代墊','預支核銷'].includes(type)?/^[56]/:null
 return prefix?Object.keys(subjects).filter(code=>prefix.test(code)):[]
}
export function display(k:string){return Object.hasOwn(subjects,k)?subjects[k]+'（'+k+'）':k}
export function summary(t:string,c:string,date:string,via:string,dest?:string){
 const what=t==='轉帳'?via+'轉入'+(dest||(via==='現金'?'銀行':'現金')):Object.hasOwn(subjects,c)?subjects[c]:t
 return (date?Number(date.slice(5,7))+'月'+Number(date.slice(8,10))+'日 ':'')+what+(t==='請款'&&what!==t?'請款':'')
}
