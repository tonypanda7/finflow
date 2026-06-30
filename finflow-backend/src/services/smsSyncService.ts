import prisma from "./prisma";
import { concurrentOllamaCall } from "./ollamaService";
import { createTransactionHash } from "./transactionHashService";
import {io} from '../index' 
import { classifyTransaction } from "./classificationServices";
export interface RawSms  {
    smsBody:string
    smsId:string
    sender:string
    timeStamp:number
}

export interface SmsSyncResult {
  success: number
  skipped: number
  failed: number
  errors: string[]
}

// Matches transaction-related bank SMS — noise filtered first
const TRANSACTION_BODY_REGEX =
  /debited|credited|withdrawn|deposited|spent|transfer|rs\.|inr|a\/c|acct|xxxx/i
const NOISE_REGEX =
  /otp|password|offer|cashback|reward|loan offer|insurance|newsletter|kyc|minimum due|due date|statement|failed/i

export const isSMS =(body:string):boolean=>{
    if(NOISE_REGEX.test(body)){
        return false
    }
    return TRANSACTION_BODY_REGEX.test(body)
}

export const syncSmsForUser = async(userId:string,messages:RawSms[])=>{
    const result:SmsSyncResult = {success:0,skipped:0,failed:0,errors:[]}
    
    if (messages.length === 0) return result
    console.log(`[SmsSync] ${messages.length} raw SMS received for user ${userId}`)

    const bankSms = messages.filter(m=>isSMS(m.smsBody)) 
    const filteredSms = messages.length-bankSms.length
    result.skipped+=filteredSms

    console.log(`[SmsSync] ${bankSms.length} bank SMS after filter (${filteredSms} noise filtered)`)

    if (bankSms.length === 0) return result
    
    const smsIds = bankSms.map(m=>m.smsId)

    const existingSms = await prisma.importedSms.findMany({where:{userId,smsId:{in:smsIds}},select:{smsId:true}})
    const dupSms = new Set(existingSms.map(m=>m.smsId))
    const newSms = bankSms.filter(m=>!dupSms.has(m.smsId))
    const dupSmsCount = bankSms.length - newSms.length
    result.skipped+=dupSmsCount
    console.log(`[SmsSync] ${newSms.length} new SMS to parse (${dupSmsCount} already imported)`)

    if (newSms.length === 0) return result

    try{
        await concurrentOllamaCall(newSms.map(m=>({email_ID:m.smsId,content:m.smsBody})),
        async (parsed)=>{
            for (const [smsId,transaction] of parsed){
                if (!transaction) {
                result.skipped++
                console.log(`[SmsSync] SMS ${smsId} not identified as a transaction`)
                continue
                }
                try{
                    const sms = newSms.find(m=>m.smsId===smsId)!
                    const parsedDate = new Date(transaction.dateTime)
                    const finalDate = isNaN(parsedDate.getTime())
                    ? new Date(sms.timeStamp)
                    : parsedDate

                    const bankAcc =await prisma.bankAccount.upsert({where:{userId_accountNumber_bankName:{userId,accountNumber:transaction.accountNumber,bankName:transaction.bankName}},
                        update:{balance:transaction.balance?? 0},
                        create:{userId,accountNumber:transaction.accountNumber,bankName:transaction.bankName,accountType:'SAVINGS',balance:transaction.balance??0}})
                    
                    const savedTransaction = await prisma.transaction.create({
                        data: {
                            userId,
                            bankAccountId: bankAcc.id,
                            type: transaction.type,
                            amount: transaction.amount,
                            description: transaction.description,
                            dateTime: finalDate,
                            category: 'UNIDENTIFIED',
                            categorySource: 'AI',
                            needsReview:true,
                            source: 'SMS',
                            transactionHash: createTransactionHash(
                            userId,
                            transaction.accountNumber,
                            transaction.amount,
                            transaction.type,
                            finalDate
                            )
                        }
                    })
                    await prisma.importedSms.create({ data: { userId, smsId } })

                    // Classify async — don't block the loop
                    classifyTransaction(userId, savedTransaction.id, savedTransaction.description).catch(
                    err => console.warn(`[SmsSync] Classification failed for ${smsId}: ${err.message}`)
                    )

                    io.to(userId).emit('new_transaction', { transaction: savedTransaction })
                    result.success++
                }catch (err: any) {
                    if (err.code === 'P2002') {
                    // transactionHash or smsId unique constraint — safe to skip
                    result.skipped++
                    console.log(`[SmsSync] Duplicate skipped (smsId: ${smsId})`)
                    continue
                    }
                    result.failed++
                    result.errors.push(`Failed (smsId: ${smsId}): ${err.message}`)
                    console.error(`[SmsSync] Save failed for SMS ${smsId}: ${err.message}`)
                }
            }   
        })
        
    }catch (err: any) {
        result.failed += newSms.length
        result.errors.push(`Ollama batch failed: ${err.message}`)
        console.error(`[SmsSync] Ollama call failed: ${err.message}`)
    }
    io.to(userId).emit('sync_complete', {
        synced: result.success,
        skipped: result.skipped,
        failed: result.failed
    })

    console.log(
        `[SmsSync] Done — success: ${result.success}, skipped: ${result.skipped}, failed: ${result.failed}`
    )
    return result
}