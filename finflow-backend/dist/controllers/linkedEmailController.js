"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.triggerSync = exports.makePrimary = exports.getLinkedEmail = exports.GmailCallBack = exports.connectGmail = void 0;
const linkedEmailServices_1 = require("../services/linkedEmailServices");
const gmail_1 = require("../services/gmail");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const SyncServices_1 = require("../services/SyncServices");
const connectGmail = (req, res) => {
    try {
        const userId = req.userId;
        const state = jsonwebtoken_1.default.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '10m' });
        const authurl = (0, gmail_1.getGmailOAuthUrl)();
        const urlWithState = `${authurl}&state=${state}`;
        res.redirect(urlWithState);
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'OAuth failed' });
    }
};
exports.connectGmail = connectGmail;
// Helper: send an HTML page that redirects to the app via deep link.
// Browsers often block 302 redirects to custom schemes (finflow://),
// so we use a JS + meta-refresh + manual button fallback.
const redirectToApp = (res, deepLink) => {
    res.setHeader('Content-Type', 'text/html');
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
  `);
};
const GmailCallBack = async (req, res) => {
    try {
        const { code, state } = req.query;
        let userId;
        try {
            const decode = jsonwebtoken_1.default.verify(state, process.env.JWT_SECRET);
            userId = decode.userId;
        }
        catch (error) {
            return redirectToApp(res, 'finflow://gmail-error?reason=invalid_state');
        }
        if (!userId || !code) {
            return redirectToApp(res, 'finflow://gmail-error?reason=missing_data');
        }
        const tokens = await (0, gmail_1.exchangeCodeForTokens)(code);
        if (!tokens.access_token) {
            return redirectToApp(res, 'finflow://gmail-error?reason=missing_tokens');
        }
        const email = await (0, gmail_1.getGmailAddress)(tokens.access_token);
        if (!email) {
            return redirectToApp(res, 'finflow://gmail-error?reason=faulty_email');
        }
        const emailExists = await (0, linkedEmailServices_1.existing)(userId, email);
        if (!emailExists) {
            await (0, linkedEmailServices_1.saveLinkedEmail)(userId, email, 'GMAIL', tokens.access_token, tokens.refresh_token || undefined);
            (0, SyncServices_1.syncEmailforUser)(userId).catch(err => console.error('Initial sync error:', err.message));
            return redirectToApp(res, `finflow://gmail-success?email=${encodeURIComponent(email)}`);
        }
        await (0, linkedEmailServices_1.updateAcesstoken)(emailExists, tokens.access_token, tokens.refresh_token || undefined);
        (0, SyncServices_1.syncEmailforUser)(userId).catch(err => console.error('Initial sync error:', err.message));
        return redirectToApp(res, `finflow://gmail-success?email=${encodeURIComponent(email)}`);
    }
    catch (error) {
        console.error(error);
        return redirectToApp(res, 'finflow://gmail-error?reason=server_error');
    }
};
exports.GmailCallBack = GmailCallBack;
const getLinkedEmail = async (req, res) => {
    try {
        const emails = await (0, linkedEmailServices_1.getLinkedEmails)(req.userId);
        return res.status(200).json({ emails });
    }
    catch (error) {
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.getLinkedEmail = getLinkedEmail;
// PUT /api/linked-emails/:id/primary
const makePrimary = async (req, res) => {
    try {
        const updated = await (0, linkedEmailServices_1.setPrimaryEmail)(req.userId, req.params.id);
        if (!updated) {
            return res.status(404).json({ message: 'Email not found' });
        }
        return res.status(200).json({ message: 'Primary email updated' });
    }
    catch (error) {
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.makePrimary = makePrimary;
const triggerSync = async (req, res) => {
    try {
        console.log(`[Backend] POST /api/linked-emails/sync hit. Request user ID: ${req.userId}`);
        (0, SyncServices_1.syncEmailforUser)(req.userId).catch(err => console.error('Manual sync error:', err.message));
        return res.status(202).json({ message: 'Sync started' });
    }
    catch (error) {
        return res.status(500).json({ message: 'Sync failed' });
    }
};
exports.triggerSync = triggerSync;
//# sourceMappingURL=linkedEmailController.js.map