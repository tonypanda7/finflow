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
    return Oauth.generateAuthUrl({access_type:'offline',prompt:'consent',scope:['https://www.googleapis.com/auth/gmail.readonly','https://www.googleapis.com/auth/userinfo.email']})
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


export interface FetchedEmail {
  gmailId: string
  from: string
  subject: string
  date: string
  body: string
}

export interface FetchEmailsResult {
  emails: FetchedEmail[]
  newAccessToken: string | null
}

const decodeGmailBody = (data: string): string => {
  const normalized = data
    .replace(/-/g, '+')
    .replace(/_/g, '/')

  return Buffer.from(normalized, 'base64').toString('utf-8')
}

const findPartByMimeType = (
  parts: any[],
  mimeType: string
): any | null => {
  for (const part of parts) {
    if (part.mimeType === mimeType && part.body?.data) {
      return part
    }

    if (part.parts?.length) {
      const nested = findPartByMimeType(part.parts, mimeType)
      if (nested) return nested
    }
  }

  return null
}

export const fetchBankEmails = async (
  accessToken: string,
  refreshToken: string,
  afterDate?: Date
): Promise<FetchEmailsResult> => {
  const oauth2Client = createOauthClient()

  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken
  })

  let newAccessToken: string | null = null

  oauth2Client.on('tokens', (tokens) => {
    if (tokens.access_token) {
      newAccessToken = tokens.access_token
    }
  })

  const gmail = google.gmail({
    version: 'v1',
    auth: oauth2Client
  })

  const bankSenders = [
    'hdfc',
    'sbi',
    'icici',
    'axis',
    'kotak',
    'yesbank',
    'indusind',
    'idfc',
    'pnb',
    'baroda',
    'unionbank',
    'canara',
    'canarabank'
  ].join(' OR ')

  const subjectFilter =
    'debited OR credited OR transaction OR alert OR spent'

  const dateFilter = afterDate
    ? `after:${Math.floor(afterDate.getTime() / 1000)}`
    : 'newer_than:1m'

  const query = `from:(${bankSenders}) subject:(${subjectFilter}) ${dateFilter}`

  const allMessages: { id?: string | null }[] = []

  let nextPageToken: string | undefined

  do {
    const listRes = await gmail.users.messages.list({
      userId: 'me',
      q: query,
      maxResults: 500,
      pageToken: nextPageToken
    })

    allMessages.push(...(listRes.data.messages || []))

    nextPageToken = listRes.data.nextPageToken || undefined
  } while (nextPageToken)

  if (allMessages.length === 0) {
    return {
      emails: [],
      newAccessToken
    }
  }

  const emails: FetchedEmail[] = []

  const CHUNK_SIZE = 20

  for (let i = 0; i < allMessages.length; i += CHUNK_SIZE) {
    const chunk = allMessages.slice(i, i + CHUNK_SIZE)

    const results = await Promise.allSettled(
      chunk.map((msg) =>
        gmail.users.messages.get({
          userId: 'me',
          id: msg.id!,
          format: 'full'
        })
      )
    )

    for (let j = 0; j < results.length; j++) {
      const result = results[j]
      const messageId = chunk[j]?.id

      if (result.status === 'rejected') {
        console.warn(
          `Failed to fetch email ${messageId}:`,
          result.reason?.message || result.reason
        )
        continue
      }

      try {
        const full = result.value

        const headers = full.data.payload?.headers || []

        const from =
          headers.find((h) => h.name === 'From')?.value || ''

        const subject =
          headers.find((h) => h.name === 'Subject')?.value || ''

        const date =
          headers.find((h) => h.name === 'Date')?.value || ''

        let body = ''

        const payload = full.data.payload

        if (payload?.parts?.length) {
          const textPart = findPartByMimeType(
            payload.parts,
            'text/plain'
          )

          if (textPart?.body?.data) {
            body = decodeGmailBody(textPart.body.data)
          } else {
            const htmlPart = findPartByMimeType(
              payload.parts,
              'text/html'
            )

            if (htmlPart?.body?.data) {
              body = decodeGmailBody(htmlPart.body.data)
            }
          }
        } else if (payload?.body?.data) {
          body = decodeGmailBody(payload.body.data)
        }

        if (!body.trim()) {
          continue
        }

        emails.push({
          gmailId: messageId!,
          from,
          subject,
          date,
          body
        })
      } catch (err: any) {
        console.warn(
          `Failed to process email ${messageId}:`,
          err.message
        )
      }
    }
  }

  return {
    emails,
    newAccessToken
  }
}