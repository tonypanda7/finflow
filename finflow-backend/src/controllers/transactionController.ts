import { protect,authReq } from "../middleware/authMiddleware";
import { createTransaction,getTransactions,getOneTransaction,editTransaction,deleteTransaction } from "../services/transactionService";
import { Response } from "express";
import { getGoalImpactWarning } from "../services/goalService";
import { classifyTransaction } from "../services/classificationServices";

export const addTransaction = async (req:authReq,res:Response)=>{
    try{
        if (!req.userId){
            return res.status(400).json({message:"Invalid token"})
        }
        const userId = req.userId!
        const {bankAccountId,type,amount,description,dateTime,note} = req.body
        
        if(!bankAccountId||!type||!amount||!description||!dateTime){
            return res.status(400).json({message:"All Fields are Required!"})
        }
        if(!['INCOME','EXPENSE','TRANSFER'].includes(type)){
            return res.status(400).json({message:"Invalid Type"})
        }
        if(!Number.isInteger(amount)||amount<0){
            return res.status(400).json({message:"Invalid Amount"})
        }
        const Transaction = await createTransaction(userId,bankAccountId,type,amount,description,new Date(dateTime),note)
        classifyTransaction(userId, Transaction.id, Transaction.description).catch(
          err => console.warn(`[Transaction] Classification failed for ${Transaction.id}: ${err.message}`)
        )
        const goalWarnings = Transaction.type === 'EXPENSE'
          ? await getGoalImpactWarning(userId, Transaction.amount).catch(() => [])
          : []
        return res.status(201).json({message:"Transaction added",Transaction,goalWarnings})
    }catch(error){
        console.error('[TransactionController] addTransaction error:', error)
        return res.status(500).json({message:"Server Error!!!"})
    }
}

export const viewTransactions = async (req:authReq,res:Response)=>{
    try{
        const userId = req.userId!
        const limit = 20
        const page = parseInt(req.query.page as string) || 1
        const days = req.query.days ? parseInt(req.query.days as string) : undefined
        const Transaction = await getTransactions(userId, limit, (page-1)*limit, days)
        res.status(200).json({
            Transaction,page,limit
        })
    }catch(error){
        return res.status(500).json({message:"Server Error!!"})
    }
}

export const viewTransaction = async (req:authReq,res:Response)=>{
    try{
        const userId = req.userId!
        const id = req.params.id as string 
        const Transaction=await getOneTransaction(userId,id)
        if (!Transaction) {
            return res.status(404).json({ message: 'Transaction not found' })
        }
        return res.status(200).json({Transaction})
    }catch(error){
        return res.status(500).json({message:"Server Error!!"})
    }
}

export const updateTransactions = async (req:authReq,res:Response)=>{
    try{
        const userId = req.userId!
        const id = req.params.id as string 
        const {amount,description,dateTime,category,note}=req.body
        const Transaction=await getOneTransaction(userId,id)
        if (!Transaction) {
            return res.status(404).json({ message: 'Transaction not existing' })
        }
        const updateData : any = {
            ...(amount && {amount}),
            ...(description && {description}),
            ...(dateTime && { dateTime: new Date(dateTime)}),
            ...(note && {note}),
            ...(category && {category,categorySource:'MANUAL'as const})
        }
        await editTransaction(id,userId,updateData)
        
        res.status(200).json({message:'transaction updated!'})
    }catch(error){
        return res.status(500).json({message:"Server Error!!"})
    }
}

export const removeTransactions = async (req:authReq,res:Response)=>{
    try{
        const userId = req.userId!
        const id = req.params.id as string 
        const Transaction=await getOneTransaction(userId,id)
        if (!Transaction) {
            return res.status(404).json({ message: 'Transaction not found' })
        }
        await deleteTransaction(id,userId)
        return res.status(200).json({message:'Transaction Deleted!'})
    }catch(error){
        return res.status(500).json({message:"Server Error!!"})
    }
}


