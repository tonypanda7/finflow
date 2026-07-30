import prisma from "./prisma";
import { AccountType } from "@prisma/client";

export const createBankAccount = async (userId: string,bankName: string,accountType: AccountType,accountNumber: string,balance: number,color: string) =>{
    return await prisma.bankAccount.create({data:{userId,bankName,accountType,accountNumber,balance,color}})
}

export const viewAllBankAcc = async (userId:string)=>{
    const accounts = await prisma.bankAccount.findMany({where:{userId},orderBy:{createdAt:'desc'}})
    
    // Self-healing check: Ensure every user has a default Cash Wallet account
    const hasCash = accounts.some(acc => acc.accountType === 'CASH')
    if (!hasCash) {
        try {
            const defaultCash = await prisma.bankAccount.create({
                data: {
                    userId,
                    bankName: 'Cash Wallet',
                    accountType: 'CASH',
                    accountNumber: 'CASH_WALLET',
                    balance: 0,
                    color: '#22c55e', // Green
                }
            })
            accounts.push(defaultCash)
        } catch (err: any) {
            console.warn('[BankService] Failed to create default Cash Wallet:', err.message)
        }
    }
    return accounts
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