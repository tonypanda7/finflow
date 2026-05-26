import type{ Request,Response,NextFunction } from "express";
import { verifyToken } from "../utils/jwt";

export interface authReq extends Request {
    userId?:string
}

export const protect = (req : authReq,res:Response,next:NextFunction)=>{
    try{
        const authHeader = req.headers.authorization
        if (!authHeader||!authHeader.startsWith('Bearer ')){
            return res.status(401).json({message:'Token not Vaild!'})
        }

        const token = authHeader.split(' ')[1]!
        const decode = verifyToken(token) as {userId:string}
        req.userId=decode.userId
        next()
    }catch(error){
        res.status(500).json({message:'server error'})
    }
}