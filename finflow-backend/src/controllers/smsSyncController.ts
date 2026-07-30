import { authReq } from "../middleware/authMiddleware";
import { Response } from "express";
import { RawSms,syncSmsForUser } from "../services/smsSyncService";
import prisma from "../services/prisma";

export const syncSmsService = async(req:authReq,res:Response)=>{
    
    try{
        const userId= req.userId!
        const{ messages }= req.body as {messages:RawSms[]}

        if (!Array.isArray(messages)||messages.length===0){
            return res.status(400).json({ message: 'No SMS messages provided' })
        }

        if (!messages.every(m=>typeof m.sender==='string'&&typeof m.smsBody==='string'&&typeof m.smsId==='string'&&typeof m.timeStamp==='number')){
            return res.status(400).json({ message: 'Invalid message format. Expected: smsId, body, sender, timestamp' })
        }
        
        const result = await syncSmsForUser(userId,messages)

        return res.status(200).json({
            message: `Processed ${messages.length} SMS messages`,
            success: result.success,
            skipped: result.skipped,
            failed: result.failed
        })
    }catch (error: any) {
    console.error('[SmsController] Sync error:', error.message)
    return res.status(500).json({ message: 'Server error' })
  }
}

export const getSmsStatus = async (req:authReq,res:Response)=>{
    try{
        const userId = req.userId!
        const importedSmsCount = await prisma.importedSms.count({where:{userId}})
        const lastImported = await prisma.importedSms.findFirst({where:{userId},orderBy:{createdAt:'desc'},select:{createdAt:true}})
        return res.status(200).json({
        importedSmsCount,
        lastSyncedAt: lastImported?.createdAt ?? null
        })
    }catch (error) {
        return res.status(500).json({ message: `Server error:${error}` })
    }
}