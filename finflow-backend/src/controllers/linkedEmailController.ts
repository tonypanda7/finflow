import { Response,Request  } from "express";
import { authReq } from "../middleware/authMiddleware";
import { saveLinkedEmail,setPrimaryEmail,getLinkedEmails,existing,updateAcesstoken } from "../services/linkedEmailServices";
import { getGmailOAuthUrl,exchangeCodeForTokens,getGmailAddress } from "../services/gmail";
import  Jwt  from "jsonwebtoken";
import { syncEmailforUser } from '../services/syncServices'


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

// Helper: send an HTML page that redirects to the app via deep link.
// Browsers often block 302 redirects to custom schemes (finflow://),
// so we use a JS + meta-refresh + manual button fallback.
const redirectToApp = (res: Response, deepLink: string) => {
  res.setHeader('Content-Type', 'text/html')
  return res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8"/>
      <meta http-equiv="refresh" content="1;url=${deepLink}"/>
      <title>Redirecting to FinFlow…</title>
      <style>
        body { font-family: -apple-system, sans-serif; display:flex; justify-content:center; align-items:center; height:100vh; margin:0; background:#f9f9f9; }
        .card { text-align:center; padding:40px; }
        a { display:inline-block; margin-top:20px; padding:14px 32px; background:#1565c0; color:#fff; text-decoration:none; border-radius:10px; font-weight:700; font-size:16px; }
      </style>
    </head>
    <body>
      <div class="card">
        <h2>Redirecting to FinFlow…</h2>
        <p>If the app doesn't open automatically:</p>
        <a href="${deepLink}">Open FinFlow</a>
      </div>
      <script>window.location.href = "${deepLink}";</script>
    </body>
    </html>
  `)
}

export const GmailCallBack=async(req:Request,res:Response)=>{
    try{
        const {code,state}=req.query
        let userId:string
        try{
        const decode = Jwt.verify(state as string,process.env.JWT_SECRET as string) as {userId:string}
        userId = decode.userId
        }catch(error){
            return redirectToApp(res, 'finflow://gmail-error?reason=invalid_state')
        }
        if (!userId||!code){
            return redirectToApp(res, 'finflow://gmail-error?reason=missing_data')
        }

        const tokens= await exchangeCodeForTokens(code as string)

        if (!tokens.access_token){
            return redirectToApp(res, 'finflow://gmail-error?reason=missing_tokens')
        }
        const email = await getGmailAddress(tokens.access_token)
        if (!email){
            return redirectToApp(res, 'finflow://gmail-error?reason=faulty_email')
        }
        const emailExists = await existing(userId,email)
        if (!emailExists){
            await saveLinkedEmail(userId as string,email,'GMAIL',tokens.access_token,tokens.refresh_token||undefined)

            syncEmailforUser(userId).catch(err =>
              console.error('Initial sync error:', err.message)
            )

            return redirectToApp(res, `finflow://gmail-success?email=${encodeURIComponent(email)}`)
        }

        await updateAcesstoken(emailExists,tokens.access_token,tokens.refresh_token||undefined)

        syncEmailforUser(userId).catch(err =>
              console.error('Initial sync error:', err.message)
            )
        
        return redirectToApp(res, `finflow://gmail-success?email=${encodeURIComponent(email)}`)

    }catch (error) {
    console.error(error)
    return redirectToApp(res, 'finflow://gmail-error?reason=server_error')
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

export const triggerSync = async (req: authReq, res: Response) => {
  try {
    console.log(`[Backend] POST /api/linked-emails/sync hit. Request user ID: ${req.userId}`);
    const result = await syncEmailforUser(req.userId!)
    console.log(`[Backend] Manual Sync completed. Result:`, JSON.stringify(result));
    console.log('hi')
    return res.status(200).json({
      message: 'Sync complete',
      ...result
    })
  } catch (error) {
    return res.status(500).json({ message: 'Sync failed' })
  }
}