import { Response,Request  } from "express";
import { authReq } from "../middleware/authMiddleware";
import { saveLinkedEmail,setPrimaryEmail,getLinkedEmails,existing,updateAcesstoken } from "../services/linkedEmailServices";
import { getGmailOAuthUrl,exchangeCodeForTokens,getGmailAddress } from "../services/gmail";
import  Jwt  from "jsonwebtoken";

export const connectGmail=(req:authReq,res:Response)=>{
    try{
        const userId = req.userId!
        const state = Jwt.sign({userId},process.env.JWT_SECRET as string,{expiresIn:'10m'})
        const authurl = getGmailOAuthUrl()
        const urlWithState = `${authurl}&state=${state}`
        res.redirect(urlWithState)
    }catch (error) {
    console.error(error)
    return res.status(500).json({ message: 'OAuth failed' })
  }
}

export const GmailCallBack=async(req:Request,res:Response)=>{
    try{
        const {code,state}=req.query
        let userId:string
        try{
        const decode = Jwt.verify(state as string,process.env.JWT_SECRET as string) as {userId:string}
        userId = decode.userId
        }catch(error){
            return res.status(400).json({ message: 'Invalid or expired state' })
        }
        if (!userId||!code){
            return res.status(400).json({ message: 'Missing code or state' })
        }

        const tokens= await exchangeCodeForTokens(code as string)

        if (!tokens.access_token){
            return res.status(400).json({ message: 'Missing access token' })
        }
        const email = await getGmailAddress(tokens.access_token)
        if (!email){
            return res.status(400).json({ message: 'faulty email address' })
        }
        const emailExists = await existing(userId,email)
        if (!emailExists){
            await saveLinkedEmail(userId as string,email,'GMAIL',tokens.access_token,tokens.refresh_token||undefined)

            return res.status(200).json({
            message: 'Gmail connected successfully',
            email: email
            })
        }
        await updateAcesstoken(emailExists,tokens.access_token,tokens.refresh_token||undefined)

        return res.status(200).json({
        message: 'access token updated successfully',
        email: email
        })

    }catch (error) {
    console.error(error)
    return res.status(500).json({ message: 'OAuth failed' })
  }
}

export const getLinkedEmail = async (req: authReq, res: Response) => {
  try {
    const emails = await getLinkedEmails(req.userId!)
    return res.status(200).json({ emails })
  } catch (error) {
    return res.status(500).json({ message: 'Server error' })
  }
}

// PUT /api/linked-emails/:id/primary
export const makePrimary = async (req: authReq, res: Response) => {
  try {

    const updated =await setPrimaryEmail(req.userId!,req.params.id as string)
    if (!updated) {
        return res.status(404).json({message: 'Email not found'})
    }
    return res.status(200).json({ message: 'Primary email updated' })
    } catch (error) {
    return res.status(500).json({ message: 'Server error' })
  }
}
