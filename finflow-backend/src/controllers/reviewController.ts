import { Response } from "express";
import { authReq } from "../middleware/authMiddleware";
import { Category } from "@prisma/client";
import prisma from "../services/prisma";
import { UserUpdateCategory } from "../services/classificationServices";

export const getReviewQueue = async (req:authReq,res:Response)=>{
    try{
        const userId = req.userId!
        const transactions =  await prisma.transaction.findMany({where:{userId,needsReview:true},
            orderBy:{dateTime:'desc'},
            include:{bankAccount:{select:{bankName:true,accountType:true}}},
            take:50}
        )
        return res.status(200).json({
        transactions,
        count: transactions.length
        })
    }catch (error) {
    return res.status(500).json({ message: 'Server error' })
    }
} 

export const correctCategory = async (req:authReq,res:Response)=>{
    try{
        const userId = req.userId!
        const id = req.params.id as string
        const {category,ApplyToAll}= req.body

        const validCategories = Object.values(Category).filter(c=>c!=='UNIDENTIFIED')
        if (!category||!validCategories.includes(category)){
            return res.status(400).json({
                message: `Invalid category. Must be one of: ${validCategories.join(', ')}`
            })
        }
        const result = await UserUpdateCategory(userId,category as Category,id,ApplyToAll)

        return res.status(200).json({
            message: ApplyToAll
                ? 'Category updated. All similar past transactions are being updated in the background.'
                : 'Category updated.',
            ...result
            })
    }catch (err: any) {
        if (err.message === 'Transaction not found') {
        return res.status(404).json({ message: 'Transaction not found' })
        }
        return res.status(500).json({ message: 'Server error' })
    }
}

export const getReviewCount = async (req:authReq,res:Response)=>{
    try{
        const userId = req.userId!
        const transactionsCount =  await prisma.transaction.count({where:{userId,needsReview:true}})
        return res.status(200).json({
        transactionsCount
        })
    }catch (error) {
    return res.status(500).json({ message: 'Server error' })
    }
} 