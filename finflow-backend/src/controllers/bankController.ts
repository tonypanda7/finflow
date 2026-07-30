import { createBankAccount,viewAllBankAcc,viewBankAcc,updateAcc,deleteAcc,accountHasTransactions } from "../services/bankservice";
import { AccountType } from "@prisma/client";
import { authReq } from "../middleware/authMiddleware";
import { Response } from "express";

export const viewAccount = async (req:authReq,res:Response)=>{
    try{
        const userId = req.userId!
        const id = req.params.id as string 
        const acc = await viewBankAcc(userId,id)
        if (!acc){
            return res.status(400).json({message:"Account not Found!"})
        }
        return res.status(200).json({acc})
    }catch(error){
        console.error('[BankController] viewAccount error:', error)
        return res.status(500).json({message:"Server Error!"})
    }
}

export const viewAccounts = async (req:authReq,res:Response)=>{
    try{
        const userId = req.userId!
        const acc = await viewAllBankAcc(userId)
        return res.status(200).json({acc})
    }catch(error){
        console.error('[BankController] viewAccounts error:', error)
        return res.status(500).json({message:"Server Error!"})
    }
}

export const editAccount = async (req:authReq,res:Response)=>{
    try{
        const userId = req.userId!
        const id = req.params.id as string 
        const {bankName,accountType,accountNumber,balance,color} = req.body
        const acc = await viewBankAcc(userId,id)
        if (!acc){
            return res.status(400).json({message:"Account does not exist!"})
        }
        const data:any={
        ...(bankName && {bankName}),
        ...(accountType && {accountType}),
        ...(accountNumber&&{accountNumber}),
        ...(balance!==undefined&&{balance}),
        ...(color&&{color})
        }
        await updateAcc(userId,id,data)
        return res.status(200).json({message:'Account Updated!'})
    }catch(error){
        console.error('[BankController] editAccount error:', error)
        return res.status(500).json({message:"Server Error!"})
    }
}

export const removeAccount = async (req:authReq,res:Response)=>{
    try{
        const userId = req.userId!
        const id = req.params.id as string 
        const acc = await viewBankAcc(userId,id)
        if (!acc){
            return res.status(400).json({message:"Account does not exist!"})
        }
        const hasTransaction = await accountHasTransactions(id)
        if (hasTransaction){
            return res.status(400).json({message:"Cannot delete account with existing transactions. Delete all transactions first."})
        }
        await deleteAcc(userId,id)
        return res.status(200).json({message:'Account deleted!'})
    }catch(error){
        console.error('[BankController] removeAccount error:', error)
        return res.status(500).json({message:"Server Error!"})
    }
}

