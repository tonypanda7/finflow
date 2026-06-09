import prisma from "./prisma";
import { EmailProvider } from '@prisma/client'

// Save a newly connected email
export const existing = async (
  userId: string,
  emailAddress: string
) => {
  const existing = await prisma.linkedEmail.findFirst({where:{userId,emailAddress}})
  if (existing){
    return existing.id
  }else{
    return null
  }
}

export const updateAcesstoken =async (
  id: string,
  accessToken: string,
  refreshToken?: string)=>{
    return await prisma.linkedEmail.updateMany({where:{id},data:{accessToken,...(refreshToken && refreshToken.trim() !== '' && { refreshToken }),isActive:true}})
  }

export const saveLinkedEmail = async (
  userId: string,
  emailAddress: string,
  provider: EmailProvider,
  accessToken: string,
  refreshToken: string | undefined
) => {
  const count = await prisma.linkedEmail.count({where:{userId}})
  return prisma.linkedEmail.create({data:{userId,emailAddress,provider,accessToken,refreshToken:refreshToken ?? '',isPrimary:count===0}})
}

export const getLinkedEmails = async(userId:string)=>{
  return await prisma.linkedEmail.findMany({where:{userId},select:{id:true,emailAddress:true,provider:true,isActive:true,isPrimary:true,lastSyncedAt:true}})
}

export const setPrimaryEmail = async (userId:string,email:string)=>{
  return await prisma.$transaction([
  prisma.linkedEmail.updateMany({where:{userId},data:{isPrimary:false}}),

  prisma.linkedEmail.update({where:{userId,id:email},data:{isPrimary:true}})
  ])
}