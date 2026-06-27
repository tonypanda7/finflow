"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchBankEmails = exports.getGmailAddress = exports.exchangeCodeForTokens = exports.getGmailOAuthUrl = exports.createOauthClient = void 0;
const googleapis_1 = require("googleapis");
const createOauthClient = () => {
    return new googleapis_1.google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, process.env.GOOGLE_REDIRECT_URI);
};
exports.createOauthClient = createOauthClient;
const getGmailOAuthUrl = () => {
    const Oauth = (0, exports.createOauthClient)();
    return Oauth.generateAuthUrl({ access_type: 'offline', prompt: 'consent', scope: ['https://www.googleapis.com/auth/gmail.readonly', 'https://www.googleapis.com/auth/userinfo.email'] });
};
exports.getGmailOAuthUrl = getGmailOAuthUrl;
const exchangeCodeForTokens = async (code) => {
    const oauth = (0, exports.createOauthClient)();
    const { tokens } = await oauth.getToken(code);
    return tokens;
};
exports.exchangeCodeForTokens = exchangeCodeForTokens;
const getGmailAddress = async (accessToken) => {
    const oauth2Client = (0, exports.createOauthClient)();
    oauth2Client.setCredentials({ access_token: accessToken });
    const oauth2 = googleapis_1.google.oauth2({ version: 'v2', auth: oauth2Client });
    const { data } = await oauth2.userinfo.get();
    return data.email;
};
exports.getGmailAddress = getGmailAddress;
const decodeGmailBody = (data) => {
    const normalized = data
        .replace(/-/g, '+')
        .replace(/_/g, '/');
    return Buffer.from(normalized, 'base64').toString('utf-8');
};
const findPartByMimeType = (parts, mimeType) => {
    for (const part of parts) {
        if (part.mimeType === mimeType && part.body?.data) {
            return part;
        }
        if (part.parts?.length) {
            const nested = findPartByMimeType(part.parts, mimeType);
            if (nested)
                return nested;
        }
    }
    return null;
};
const fetchBankEmails = async (accessToken, refreshToken, afterDate) => {
    const oauth2Client = (0, exports.createOauthClient)();
    oauth2Client.setCredentials({
        access_token: accessToken,
        refresh_token: refreshToken
    });
    let newAccessToken = null;
    oauth2Client.on('tokens', (tokens) => {
        if (tokens.access_token) {
            newAccessToken = tokens.access_token;
        }
    });
    const gmail = googleapis_1.google.gmail({
        version: 'v1',
        auth: oauth2Client
    });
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
    ].join(' OR ');
    const subjectFilter = 'debited OR credited OR transaction OR alert OR spent';
    const dateFilter = afterDate
        ? `after:${Math.floor(afterDate.getTime() / 1000)}`
        : 'newer_than:1m';
    const query = `from:(${bankSenders}) subject:(${subjectFilter}) ${dateFilter}`;
    const allMessages = [];
    let nextPageToken;
    do {
        const listRes = await gmail.users.messages.list({
            userId: 'me',
            q: query,
            maxResults: 500,
            pageToken: nextPageToken
        });
        allMessages.push(...(listRes.data.messages || []));
        nextPageToken = listRes.data.nextPageToken || undefined;
    } while (nextPageToken);
    if (allMessages.length === 0) {
        return {
            emails: [],
            newAccessToken
        };
    }
    const emails = [];
    const CHUNK_SIZE = 20;
    for (let i = 0; i < allMessages.length; i += CHUNK_SIZE) {
        const chunk = allMessages.slice(i, i + CHUNK_SIZE);
        const results = await Promise.allSettled(chunk.map((msg) => gmail.users.messages.get({
            userId: 'me',
            id: msg.id,
            format: 'full'
        })));
        for (let j = 0; j < results.length; j++) {
            const result = results[j];
            const messageId = chunk[j]?.id;
            if (result.status === 'rejected') {
                console.warn(`Failed to fetch email ${messageId}:`, result.reason?.message || result.reason);
                continue;
            }
            try {
                const full = result.value;
                const headers = full.data.payload?.headers || [];
                const from = headers.find((h) => h.name === 'From')?.value || '';
                const subject = headers.find((h) => h.name === 'Subject')?.value || '';
                const date = headers.find((h) => h.name === 'Date')?.value || '';
                let body = '';
                const payload = full.data.payload;
                if (payload?.parts?.length) {
                    const textPart = findPartByMimeType(payload.parts, 'text/plain');
                    if (textPart?.body?.data) {
                        body = decodeGmailBody(textPart.body.data);
                    }
                    else {
                        const htmlPart = findPartByMimeType(payload.parts, 'text/html');
                        if (htmlPart?.body?.data) {
                            body = decodeGmailBody(htmlPart.body.data);
                        }
                    }
                }
                else if (payload?.body?.data) {
                    body = decodeGmailBody(payload.body.data);
                }
                if (!body.trim()) {
                    continue;
                }
                emails.push({
                    gmailId: messageId,
                    from,
                    subject,
                    date,
                    body
                });
            }
            catch (err) {
                console.warn(`Failed to process email ${messageId}:`, err.message);
            }
        }
    }
    return {
        emails,
        newAccessToken
    };
};
exports.fetchBankEmails = fetchBankEmails;
//# sourceMappingURL=gmail.js.map