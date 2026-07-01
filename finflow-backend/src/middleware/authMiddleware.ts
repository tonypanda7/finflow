import type{ Request,Response,NextFunction } from "express";
import { verifyToken } from "../utils/jwt";

export interface authReq extends Request {
    userId?:string
}

export const protect = (req : authReq,res:Response,next:NextFunction)=>{
    try{
        let token: string | undefined

        const authHeader = req.headers.authorization
        if (authHeader && authHeader.startsWith('Bearer ')){
            token = authHeader.split(' ')[1]
        } else if (req.query && req.query.token) {
            token = req.query.token as string
        }

        if (!token){
            return res.status(401).json({message:'Token not Vaild!'})
        }

        const decode = verifyToken(token) as {userId:string}
        req.userId=decode.userId
        next()
    }catch(error){
        console.error("Authentication error:", error);
        return res.status(401).json({message:'Token not Valid!'});
    }
}