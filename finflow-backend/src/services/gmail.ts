import { google } from "googleapis";

export const createOauthClient = () =>{
    return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  )
}

export const getGmailOAuthUrl = ()=>{
    const Oauth = createOauthClient()
    return Oauth.generateAuthUrl({access_type:'offline',scope:['https://www.googleapis.com/auth/gmail.readonly','https://www.googleapis.com/auth/userinfo.email']})
}

export const exchangeCodeForTokens = async(code:string) =>{
    const oauth=createOauthClient()
    const {tokens} = await oauth.getToken(code)
    return tokens
}

export const getGmailAddress = async (accessToken: string) => {
  const oauth2Client = createOauthClient()
  oauth2Client.setCredentials({ access_token: accessToken })
  
  const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client })
  const { data } = await oauth2.userinfo.get()
  return data.email
}