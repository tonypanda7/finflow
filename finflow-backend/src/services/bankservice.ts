import prisma from "./prisma";
import { AccountType } from "@prisma/client";

export const createBankAccount = async (userId: string,bankName: string,accountType: AccountType,accountNumber: string,balance: number,color: string) =>{
    return await prisma.bankAccount.create({data:{userId,bankName,accountType,accountNumber,balance,color}})
}

export const viewAllBankAcc = async (userId:string)=>{
    return await prisma.bankAccount.findMany({where:{userId},orderBy:{createdAt:'desc'}})
}

export const viewBankAcc = async (userId:string,id:string)=>{
    return await prisma.bankAccount.findMany({where:{userId,id}})
}

export const updateAcc = async (userId:string,id:string,data:{bankName?: string,accountType?: AccountType,accountNumber?: string,balance?: number,color?: string})=>{
    return await prisma.bankAccount.updateMany({where:{userId,id},data})
}

export const deleteAcc = async (userId:string,id:string)=>{
    return await prisma.bankAccount.deleteMany({where:{userId,id}})
}

export const accountHasTransactions = async (
  accountId: string
) => {
  const count = await prisma.transaction.count({
    where: { bankAccountId: accountId }
  })
  return count > 0  // returns true if transactions exist
}