import jwt from 'jsonwebtoken'

const jwtsercet = process.env.JWT_SECRET as string
if (!jwtsercet) {
    throw new Error("FATAL: JWT_SECRET environment variable is missing inside backend configuration.")
}

export const generateToken = (userId:string)=>{
    return jwt.sign({userId},jwtsercet,{expiresIn:'7d'})
}

export const verifyToken = (token:string)=>{
    return jwt.verify(token,jwtsercet)
}