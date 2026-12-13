import prisma from "./prisma";
import { TransactionType, Category, CategorySource } from '@prisma/client'

export const createTransaction = async (userId: string,bankAccountId: string,type: 'INCOME' | 'EXPENSE' | 'TRANSFER',amount: number,description: string,dateTime: Date,note?: string)=>{
    return await prisma.transaction.create({data:{userId,bankAccountId,type,amount,description,dateTime,note}})
}

export const getTransactions=async (userId:string,limit:number,offset:number,days?:number)=>{
    let whereClause: any = { userId }
    if (days) {
        const cutoffDate = new Date()
        cutoffDate.setDate(cutoffDate.getDate() - days)
        whereClause.dateTime = {
            gte: cutoffDate
        }
    }
    return await prisma.transaction.findMany({
        where : whereClause,
        orderBy : [{dateTime:'desc'}, {id:'desc'}],
        take: limit,
        skip:offset,
        include:{
            bankAccount:{select:{bankName:true,accountType:true}}
        }

    })
}

export const getOneTransaction=async (userId:string,id:string)=>{
    return await prisma.transaction.findFirst({
        where : {userId,id},
        include:{
            bankAccount:{select:{bankName:true,accountType:true}}
        }

    })
}

export const editTransaction = async (transactionId:string,
    userId:string,
    data:{
    amount?: number
    description?: string
    note?: string
    category?: Category
    categorySource?: CategorySource
    dateTime?: Date
  })=>{
    return await prisma.transaction.updateMany({where:{id:transactionId,userId},data})
}

export const deleteTransaction = async (transactionId:string,userId:string)=>{
    return await prisma.transaction.deleteMany({where:{id:transactionId,userId}})
}