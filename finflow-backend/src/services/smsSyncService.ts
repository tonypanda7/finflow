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

// Common DLT sender-ID codes -> full bank name. Sender IDs look like "AD-HDFCBK" or "VM-ICICIB":
// a 2-letter carrier prefix, a dash, then a bank code (sometimes with a trailing "-S"/"-T").
const SENDER_BANK_MAP: Record<string, string> = {
  HDFCBK: 'HDFC Bank', HDFC: 'HDFC Bank',
  ICICIB: 'ICICI Bank', ICICI: 'ICICI Bank',
  SBIINB: 'State Bank of India', SBIPSG: 'State Bank of India', SBICRD: 'State Bank of India', SBI: 'State Bank of India',
  AXISBK: 'Axis Bank', AXIS: 'Axis Bank',
  KOTAKB: 'Kotak Mahindra Bank', KOTAK: 'Kotak Mahindra Bank',
  PNBSMS: 'Punjab National Bank', PNB: 'Punjab National Bank',
  YESBNK: 'Yes Bank',
  INDUSB: 'IndusInd Bank',
  IDFCFB: 'IDFC First Bank', IDFC: 'IDFC First Bank',
  BOIIND: 'Bank of India',
  CANBNK: 'Canara Bank', CANARA: 'Canara Bank',
  UNIONB: 'Union Bank of India',
  RBLBNK: 'RBL Bank', RBL: 'RBL Bank',
  FEDBNK: 'Federal Bank',
  BOBTXN: 'Bank of Baroda', BARODA: 'Bank of Baroda', BOB: 'Bank of Baroda',
  CENTBK: 'Central Bank of India',
  INDBNK: 'Indian Bank',
  IOBCHN: 'Indian Overseas Bank', IOBNET: 'Indian Overseas Bank',
  KVBANK: 'Karur Vysya Bank', KVB: 'Karur Vysya Bank',
  SIBSMS: 'South Indian Bank',
  DCBBNK: 'DCB Bank',
  AUBANK: 'AU Small Finance Bank', AUSFB: 'AU Small Finance Bank',
  BANDHN: 'Bandhan Bank',
  EQUITAS: 'Equitas Small Finance Bank',
  UJJIVN: 'Ujjivan Small Finance Bank',
  UCOBNK: 'UCO Bank',
  // Payment banks — these are DIFFERENT entity codes from the telecom promo codes below.
  // e.g. Airtel Payments Bank txn SMS use "AIRBNK"/"AIRPAY", not the plain "AIRTEL" promo code.
  PAYTM: 'Paytm Payments Bank', PAYTMB: 'Paytm Payments Bank',
  AIRBNK: 'Airtel Payments Bank', AIRPAY: 'Airtel Payments Bank',
  JIOPAY: 'Jio Payments Bank', JIOBNK: 'Jio Payments Bank',
  IPPBNK: 'India Post Payments Bank', IPPB: 'India Post Payments Bank',
  FINOPB: 'Fino Payments Bank',
  HSBCIN: 'HSBC', CITIBK: 'Citibank', SCBLTD: 'Standard Chartered', DBSBNK: 'DBS Bank',
}

const TELECOM_PROMO_REGEX =
  /^(AIRTEL|AIRINF|AIRPRM|AIRTL|VODAFO|VODAF|VDFN|VIINDI|IDEA|BSNL|MTNL|RJIO|JIOSMS|JIOPRO|JIOOFR|JIOCARE|JIOINF|TATAPL|TATASK|TATADO|DISHTV|ACTFIB|HATHWY)/i


const GENERIC_BANK_PATTERN = /BANK|BNK|^UPI/i

export const isBankSender = (sender: string): boolean => {
  const core = sender.replace(/^[A-Z]{2}-/i, '').replace(/-[A-Z]$/i, '').toUpperCase()
  if (TELECOM_PROMO_REGEX.test(core)) return false
  if (Object.keys(SENDER_BANK_MAP).some(code => core.includes(code))) return true
  return GENERIC_BANK_PATTERN.test(core)
}

export const extractBankFromSender = (sender: string): string => {
  const core = sender.replace(/^[A-Z]{2}-/i, '').replace(/-[A-Z]$/i, '').toUpperCase()
  for (const code of Object.keys(SENDER_BANK_MAP)) {
    if (core.includes(code)) return SENDER_BANK_MAP[code]
  }
  return core || 'Unknown Bank'
}
// Matches transaction-related bank SMS — noise filtered first
const TRANSACTION_BODY_REGEX =
  /debited|credited|withdrawn|deposited|spent|transfer|rs\.|inr|a\/c|acct|xxxx/i
const NOISE_REGEX =
  /otp|password|offer|cashback|reward|loan offer|insurance|newsletter|kyc|minimum due|due date|statement|failed/i

export const isSMS =(sender:string,body:string):boolean=>{
    if(!isBankSender(sender)){
        return false
    }
    
    if(NOISE_REGEX.test(body)){
        return false
    }
    
    return TRANSACTION_BODY_REGEX.test(body)
}

export const syncSmsForUser = async(userId:string,messages:RawSms[])=>{
    const result:SmsSyncResult = {success:0,skipped:0,failed:0,errors:[]}
    
    if (messages.length === 0) return result
    console.log(`[SmsSync] ${messages.length} raw SMS received for user ${userId}`)

    const bankSms = messages.filter(m=>isSMS(m.sender,m.smsBody)) 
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
        await concurrentOllamaCall(newSms.map(m=>({id:m.smsId,body:m.smsBody,sender:m.sender})),
        async (parsed)=>{
            for (const [smsId,transaction] of parsed){
                if (!transaction) {
                result.skipped++
                console.log(`[SmsSync] SMS ${smsId} not identified as a transaction`)
                continue
                }
                try{
                    const sms = newSms.find(m=>m.smsId===smsId)!
                    const deviceDate = new Date(sms.timeStamp)
                    const extractedDate = transaction.dateTime?new Date(transaction.dateTime):null
                    const ONE_DAY_MS = 24 * 60 * 60 * 1000
                    const finalDate = extractedDate && !isNaN(extractedDate.getTime()) && Math.abs(extractedDate.getTime() - deviceDate.getTime()) < ONE_DAY_MS
                    ? extractedDate
                    : deviceDate
                    const accountNumber = transaction.accountNumber ?? '0000'
                    const bankName = transaction.bankName ?? extractBankFromSender(sms.sender)
                    const bankAcc =await prisma.bankAccount.upsert({where:{userId_accountNumber_bankName:{userId,accountNumber,bankName}},
                        update:{balance:transaction.balance?? 0},
                        create:{userId,accountNumber,bankName,accountType:'SAVINGS',balance:transaction.balance??0}})
                    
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
                            accountNumber,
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