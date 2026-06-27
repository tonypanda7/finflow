import prisma from "./prisma";
import { concurrentOllamaCall } from "./ollamaService";
import { fetchBankEmails } from "./gmail";
import { io } from '../index'
import { classifyTransaction } from "./classificationServices";
import { createTransactionHash } from './transactionHashService'

export const isBankTransaction = (emailAddress:string,subject:string):boolean=>{
    const BANK_REGEX = /hdfc|sbi|icici|axis|kotak|yesbank|yes\.bank|indusind|idfc|pnb|baroda|unionbank|canara/i;

    const NOISE_KEYWORDS = [
        'otp', 'password', 'login', 'offer',
        'cashback', 'due', 'minimum', 'newsletter',
        'statement ready', 'reward'
    ]
    const emailAddressLOWER = emailAddress.toLowerCase()
    const subjectLOWER = subject.toLowerCase()
    const bank_result = BANK_REGEX.test(emailAddressLOWER)
    if (!bank_result) return false
    const subject_result = NOISE_KEYWORDS.some(b => subjectLOWER.includes(b) )
    if (subject_result) return false

    return true
}

export interface SyncResult {
    success:number,
    skipped:number,
    failed:number,
    error:string[],
    stages?: {
        linkedEmail: string;
        stage: 'FETCH_EMAILS' | 'FILTER_TRANSACTIONS' | 'OLLAMA_PARSING' | 'DATABASE_SAVE';
        status: 'SUCCESS' | 'FAILED' | 'SKIPPED';
        details?: string;
    }[]
}

export const syncEmailforUser = async (userId:string):Promise<SyncResult>=>{
    const initail:SyncResult={success:0,skipped:0,failed:0,error:[],stages:[]}
    
    console.log(`[Sync] Triggered sync for user ${userId}`);
    const linkedEmails = await prisma.linkedEmail.findMany({where:{userId,isActive:true}})
    if (linkedEmails.length === 0) {
        console.log(`[Sync] No active linked emails found for user ${userId}`);
        return initail
    }
    
    for(const linkedEmail of linkedEmails){
        console.log(`[Sync] Starting sync process for email: ${linkedEmail.emailAddress}`);
        try{
            // Stage 1: FETCH_EMAILS
            console.log(`[Sync] [FETCH_EMAILS] Fetching emails received after: ${linkedEmail.lastSyncedAt ? linkedEmail.lastSyncedAt.toISOString() : '6 months ago'}`);
            let fetchResult;
            try {
                fetchResult = await fetchBankEmails(linkedEmail.accessToken,linkedEmail.refreshToken,linkedEmail.lastSyncedAt??undefined)
                console.log(`[Sync] [FETCH_EMAILS] Successfully fetched ${fetchResult.emails.length} emails from Gmail.`);
                initail.stages!.push({
                    linkedEmail: linkedEmail.emailAddress,
                    stage: 'FETCH_EMAILS',
                    status: 'SUCCESS',
                    details: `Fetched ${fetchResult.emails.length} emails.`
                })
            } catch (err: any) {
                console.error(`[Sync] [FETCH_EMAILS] Failed to fetch emails: ${err.message}`);
                initail.stages!.push({
                    linkedEmail: linkedEmail.emailAddress,
                    stage: 'FETCH_EMAILS',
                    status: 'FAILED',
                    details: `Failed to fetch: ${err.message}`
                })
                throw err;
            }

            const {emails,newAccessToken} = fetchResult;
            if(newAccessToken){
                console.log(`[Sync] Access token refreshed. Updating token in database...`);
                await prisma.linkedEmail.update({where:{userId,id:linkedEmail.id},data:{accessToken:newAccessToken}})
            }

            // Stage 2: FILTER_TRANSACTIONS
            console.log(`[Sync] [FILTER_TRANSACTIONS] Running filter rules...`);
            const FilteredMail= []
            if (emails.length === 0) {
                console.log(`[Sync] [FILTER_TRANSACTIONS] Skipped (0 emails fetched).`);
                initail.stages!.push({
                    linkedEmail: linkedEmail.emailAddress,
                    stage: 'FILTER_TRANSACTIONS',
                    status: 'SKIPPED',
                    details: 'Zero emails fetched from Gmail.'
                })
                continue
            }

            const transactionEmails = emails.filter(e=>isBankTransaction(e.from,e.subject))
            console.log(`[Sync] [FILTER_TRANSACTIONS] Found ${transactionEmails.length} bank transaction emails out of ${emails.length} fetched.`);
            
            if (transactionEmails.length===0) {
                initail.stages!.push({
                    linkedEmail: linkedEmail.emailAddress,
                    stage: 'FILTER_TRANSACTIONS',
                    status: 'SKIPPED',
                    details: 'No emails matched bank sender/subject criteria.'
                })
                continue
            }

            for(const email of transactionEmails){
                if(await prisma.transaction.findFirst({where:{gmailMessageId:email.gmailId},select:{id:true}})){
                    initail.skipped++
                }else{
                    FilteredMail.push(email)
                }
            }

            console.log(`[Sync] [FILTER_TRANSACTIONS] Duplicates check: ${FilteredMail.length} new transaction emails to parse (${initail.skipped} already exist).`);
            if (FilteredMail.length === 0) {
                initail.stages!.push({
                    linkedEmail: linkedEmail.emailAddress,
                    stage: 'FILTER_TRANSACTIONS',
                    status: 'SKIPPED',
                    details: 'All matched transaction emails were already synced.'
                })
                continue
            }

            initail.stages!.push({
                linkedEmail: linkedEmail.emailAddress,
                stage: 'FILTER_TRANSACTIONS',
                status: 'SUCCESS',
                details: `Identified ${FilteredMail.length} new transaction emails to parse.`
            })

            // Stage 3: OLLAMA_PARSING
            console.log(`[Sync] [OLLAMA_PARSING] Connecting to Ollama at ${process.env.OLLAMA_URL || 'default'} to parse ${FilteredMail.length} emails using model ${process.env.OLLAMA_MODEL || 'default'}...`);
            let localFailed=0
            let localSuccess=0

            try{
                await concurrentOllamaCall(FilteredMail.map(e=>({email_ID:e.gmailId,content:e.body})), async(parsed)=>{
                    for ( const [gmailId,transaction] of parsed.entries()){
                        if(!transaction){
                            initail.skipped++
                            console.log(`[Sync] [DATABASE_SAVE] Email ${gmailId} was not identified by Ollama as a transaction.`);
                            continue
                        }
                        try{
                            let bankACCexists = await prisma.bankAccount.upsert({where:{userId_accountNumber_bankName:{userId,accountNumber:transaction.accountNumber,bankName:transaction.bankName}},
                                update:{balance:transaction.balance||0},
                                create:{userId,accountNumber:transaction.accountNumber,bankName:transaction.bankName,accountType:'SAVINGS',balance:transaction.balance??0}})
                            
                            const savedTransaction=await prisma.transaction.create({
                                data: {
                                userId,
                                bankAccountId: bankACCexists.id ,
                                type: transaction.type,
                                amount: transaction.amount,
                                description: transaction.description,
                                dateTime: new Date(transaction.dateTime),
                                category: 'UNIDENTIFIED',
                                categorySource: 'AI',
                                gmailMessageId: gmailId,
                                transactionHash:createTransactionHash(userId,transaction.accountNumber,transaction.amount,transaction.type,new Date(transaction.dateTime))
                                }
                            })

                            await classifyTransaction(userId,savedTransaction.id,savedTransaction.description)
                                .catch(err => console.warn(`[Sync] Classification failed: ${err.message}`))
                        
                            io.to(userId).emit('new_transaction', {
                                transaction: savedTransaction
                            })
                            initail.success++
                            localSuccess++       
                        }catch (err: any) {
                            // One transaction failing should not stop the rest
                            if (err.code === 'P2002') {

                                initail.skipped++

                                console.log(
                                    `[Sync] Duplicate transaction ignored (${gmailId})`
                                )

                                continue
                            }
                            initail.failed++
                            localFailed++
                            console.error(`[Sync] [DATABASE_SAVE] Failed to save transaction for email ${gmailId}: ${err.message}`);
                            initail.error.push(
                                `Transaction save failed (${gmailId}): ${err.message}`
                            )
                        }
                    }
                } )
                initail.stages!.push({
                    linkedEmail: linkedEmail.emailAddress,
                    stage: 'OLLAMA_PARSING',
                    status: 'SUCCESS',
                    details: `Successfully parsed ${FilteredMail.length} emails.`
                })


            }catch (err: any) {
                console.error(`[Sync] Sync failed for email ${linkedEmail.emailAddress}: ${err.message} , in concurrentollama call`);
                // One linked email failing should not stop other linked emails
                initail.error.push(
                    `Sync failed for ${linkedEmail.emailAddress}: ${err.message}`
                )
                initail.stages!.push({
                    linkedEmail: linkedEmail.emailAddress,
                    stage: 'OLLAMA_PARSING',
                    status: 'FAILED',
                    details: `failed in parsed ${FilteredMail.length} emails.`
                })

                continue
            } 

            

            console.log(`[Sync] [DATABASE_SAVE] Saved ${localSuccess} transactions successfully (${localFailed} failed).`);
            initail.stages!.push({
                linkedEmail: linkedEmail.emailAddress,
                stage: 'DATABASE_SAVE',
                status: localFailed === 0 ? 'SUCCESS' : 'FAILED',
                details: `Saved ${localSuccess} transactions successfully, ${localFailed} failed.`
            })

            await prisma.linkedEmail.update({
                    where: { id: linkedEmail.id },
                    data: { lastSyncedAt: new Date() }
                })

        }catch (err: any) {
            console.error(`[Sync] Sync failed for email ${linkedEmail.emailAddress}: ${err.message}`);
            // One linked email failing should not stop other linked emails
            initail.error.push(
                `Sync failed for ${linkedEmail.emailAddress}: ${err.message}`
            )
        } 
    }

    io.to(userId).emit('sync_complete', {
        synced: initail.success,
        skipped: initail.skipped,
        failed: initail.failed
    })

    return initail
}