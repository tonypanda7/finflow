import type {Request,Response} from 'express'
import { findUserByEmail,verifyPassword,createUser } from '../services/authService'
import { generateToken } from '../utils/jwt'

export const register = async (req:Request,res:Response)=>{
    try{
        const {name,email,password}=req.body
        if (!name||!email||!password){
            return res.status(400).json({message:"All Fields are Required!"})
        }

        const user = await findUserByEmail(email)
        if (user){
            return res.status(400).json({message:"User already exists!"})
        }
        const newUser = await createUser(name,email,password)
        const token = generateToken(newUser.id)

        return res.status(200).json({message:'User created sucessfully!',
            token,
            user :{id:newUser.id , name:newUser.name , email : newUser.email}
        })
    }
    catch(error){
        console.error("Registration error:", error);
        return res.status(500).json({message:'server error'})
    }
}

export const signIn = async (req:Request,res:Response)=>{
    try{
        const {email,password}=req.body
        if (!email||!password){
            return res.status(400).json({message:"Password and Email Required"})
        }

        const user = await findUserByEmail(email)
        if (!user){
            return res.status(401).json({message:"Invaild Credentials!"})
        }
        const passwordCheck = await verifyPassword(password,user.password)
        if (!passwordCheck){
            return res.status(401).json({message:"Invaild Credentials!"})
        }

        const token = generateToken(user.id)

        return res.status(200).json({message:'SignIn sucessfully!',
            token,
            user :{id:user.id , name:user.name , email : user.email}
        })
    }catch (error){
        console.error("Registration error:", error);
        res.status(500).json({message:"Server Error"})
    }
}
