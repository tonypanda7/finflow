import jwt from 'jsonwebtoken'

const jwtsercet = process.env.JWT_SECRET as string

export const generateToken = (userId:string)=>{
    return jwt.sign({userId},jwtsercet,{expiresIn:'7d'})
}

export const verifyToken = (token:string)=>{
    return jwt.verify(token,jwtsercet)
}