import crypto from 'crypto'

export const createTransactionHash = (userId:string,accNum:string,amount:number,type:string,dateTime:Date):string =>{
    const isDate = new Date(dateTime.toLocaleString('en-US',{timeZone:'Asia/Kolkata'}))
    const DateString = `${isDate.getFullYear()}-${isDate.getMonth()}-${isDate.getDate()}`
    const accLast4 = accNum.replace(/\D/g,'').slice(-4)

    const input = `${userId}|${accLast4}|${amount}|${type}|${DateString}`
    const hash = crypto.createHash('sha256').update(input).digest('hex')
    return hash
}