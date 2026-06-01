import prisma from './prisma'
import bcrypt from 'bcrypt'


export const findUserByEmail = async (email : string) =>{
    return await prisma.user.findUnique({
        where : {email}
    })
}

export const createUser = async (name:string,email:string,password:string)=>{
    const hashedpass = await bcrypt.hash(password,10)
    return await prisma.user.create({
        data:{
            name,email,password:hashedpass,isVerified:false,currency:'INR'
        }
    })
}

export const verifyPassword = async (plainPassword:string,hashedPassword:string)=>{
    return await bcrypt.compare(plainPassword,hashedPassword)
}