"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.googleLogin = exports.postResetPassword = exports.getResetPassword = exports.forgotPassword = exports.signIn = exports.register = void 0;
const authService_1 = require("../services/authService");
const jwt_1 = require("../utils/jwt");
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ message: "All Fields are Required!" });
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ message: "Invalid email format!" });
        }
        if (password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters!" });
        }
        const user = await (0, authService_1.findUserByEmail)(email);
        if (user) {
            return res.status(400).json({ message: "User already exists!" });
        }
        const newUser = await (0, authService_1.createUser)(name, email, password);
        const token = (0, jwt_1.generateToken)(newUser.id);
        return res.status(200).json({ message: 'User created sucessfully!',
            token,
            user: { id: newUser.id, name: newUser.name, email: newUser.email }
        });
    }
    catch (error) {
        console.error("Registration error:", error);
        return res.status(500).json({ message: 'server error' });
    }
};
exports.register = register;
const signIn = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "Password and Email Required" });
        }
        const user = await (0, authService_1.findUserByEmail)(email);
        if (!user) {
            return res.status(401).json({ message: "Invaild Credentials!" });
        }
        const passwordCheck = await (0, authService_1.verifyPassword)(password, user.password);
        if (!passwordCheck) {
            return res.status(401).json({ message: "Invaild Credentials!" });
        }
        const token = (0, jwt_1.generateToken)(user.id);
        return res.status(200).json({ message: 'SignIn sucessfully!',
            token,
            user: { id: user.id, name: user.name, email: user.email }
        });
    }
    catch (error) {
        console.error("SignIn error:", error);
        res.status(500).json({ message: "Server Error" });
    }
};
exports.signIn = signIn;
/**
 * ============================================================================
 * WORKFLOW: FORGOT PASSWORD & WEB-BASED RESET CONTROLLERS
 * ============================================================================
 *
 * 1. forgotPassword (POST /api/auth/forgot-password)
 *    - Triggered from the mobile app's "Forgot Password" form.
 *    - Generates a cryptographically secure random token (32 bytes).
 *    - Hashes this token using SHA-256 for secure storage (to prevent database leak abuse).
 *    - Sets the expiration timestamp to 1 hour from now.
 *    - Dispatches a stylized HTML email with the unique reset link.
 *
 * 2. getResetPassword (GET /api/auth/reset-password)
 *    - Triggered when the user clicks the reset link in their email inbox.
 *    - Validates the token and email parameters against database hashes.
 *    - Serves a beautiful, premium, theme-compliant HTML/CSS input form.
 *
 * 3. postResetPassword (POST /api/auth/reset-password)
 *    - Processes the HTML form submission.
 *    - Validates matching password entries.
 *    - Hashes the new password using bcrypt (salt rounds: 10).
 *    - Saves it, clears the reset fields, and renders a success confirmation card.
 */
const crypto_1 = __importDefault(require("crypto"));
const bcrypt_1 = __importDefault(require("bcrypt"));
const prisma_1 = __importDefault(require("../services/prisma"));
const emailService_1 = require("../services/emailService");
const google_auth_library_1 = require("google-auth-library");
// HTML Escaping helper to mitigate Reflected Cross-Site Scripting (XSS)
const escapeHtml = (str) => {
    return str.replace(/[&<>"']/g, (char) => {
        switch (char) {
            case '&': return '&amp;';
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '"': return '&quot;';
            case "'": return '&#39;';
            default: return char;
        }
    });
};
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ message: 'Email address is required' });
        }
        const user = await prisma_1.default.user.findUnique({ where: { email } });
        // Security practice: do not leak whether an email exists or not to prevent enumeration attacks.
        // We return a generic 200 code regardless, but we only dispatch the email if user exists.
        if (!user) {
            console.log(`[ForgotPassword] Request received for non-existent email: ${email}`);
            return res.status(200).json({ message: 'If the email exists, a password reset link has been dispatched.' });
        }
        // Generate secure random token
        const resetTokenRaw = crypto_1.default.randomBytes(32).toString('hex');
        // Hash the token using SHA-256 for secure DB storage
        const resetTokenHashed = crypto_1.default.createHash('sha256').update(resetTokenRaw).digest('hex');
        // Token expires in 1 hour
        const tokenExpiry = new Date(Date.now() + 3600000);
        // Save hashed token and expiry to the User model
        await prisma_1.default.user.update({
            where: { id: user.id },
            data: {
                resetToken: resetTokenHashed,
                resetTokenExpires: tokenExpiry
            }
        });
        // Construct the reset link pointing back to our server
        const serverUrl = process.env.SERVER_URL || `${req.protocol}://${req.get('host')}`;
        const resetLink = `${serverUrl}/api/auth/reset-password?token=${resetTokenRaw}&email=${encodeURIComponent(email)}`;
        // Dispatch the email
        await (0, emailService_1.sendResetPasswordEmail)(email, resetLink);
        return res.status(200).json({ message: 'If the email exists, a password reset link has been dispatched.' });
    }
    catch (err) {
        console.error('[ForgotPassword] Error during generation:', err.message);
        return res.status(500).json({ message: 'Server error processing password reset request' });
    }
};
exports.forgotPassword = forgotPassword;
const getResetPassword = async (req, res) => {
    try {
        const { token, email } = req.query;
        if (!token || !email) {
            return res.status(400).send('Invalid request: Missing token or email credentials.');
        }
        const escapedToken = escapeHtml(token);
        const escapedEmail = escapeHtml(email);
        // Hash the query token to compare with the DB hash
        const hashedToken = crypto_1.default.createHash('sha256').update(token).digest('hex');
        // Find the user with matching email, matching token, and check if expiry is greater than current time
        const user = await prisma_1.default.user.findFirst({
            where: {
                email: email,
                resetToken: hashedToken,
                resetTokenExpires: {
                    gt: new Date()
                }
            }
        });
        if (!user) {
            return res.status(400).send(`
        <div style="font-family: Arial, sans-serif; text-align: center; margin-top: 100px;">
          <h2 style="color: #e8384f;">Link Expired or Invalid</h2>
          <p style="color: #555;">The password reset link is invalid or has expired. Please request a new one from the app.</p>
        </div>
      `);
        }
        // Serve a premium responsive dark-mode styled HTML page matching the FinFlow branding
        return res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Reset Password - FinFlow</title>
        <style>
          body {
            background-color: #121212;
            color: #ffffff;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            padding: 20px;
            box-sizing: border-box;
          }
          .card {
            background-color: #1e1e1e;
            border: 1.5px solid #2d2d2d;
            border-radius: 16px;
            width: 100%;
            max-width: 400px;
            padding: 32px;
            box-shadow: 0 8px 24px rgba(0,0,0,0.5);
            text-align: center;
          }
          .title {
            font-size: 26px;
            font-weight: 700;
            margin-bottom: 6px;
            letter-spacing: -0.5px;
          }
          .subtitle {
            font-size: 14px;
            color: #a0a0a0;
            margin-bottom: 28px;
          }
          .form-group {
            text-align: left;
            margin-bottom: 18px;
          }
          label {
            display: block;
            font-size: 13px;
            font-weight: 600;
            color: #a0a0a0;
            margin-bottom: 6px;
          }
          input {
            width: 100%;
            padding: 14px 16px;
            background-color: #1a1a1a;
            border: 1.5px solid #2d2d2d;
            border-radius: 10px;
            color: #ffffff;
            font-size: 15px;
            box-sizing: border-box;
            outline: none;
            transition: border-color 0.2s;
          }
          input:focus {
            border-color: #e8384f;
          }
          .btn {
            background-color: #e8384f;
            color: #ffffff;
            border: none;
            border-radius: 10px;
            padding: 16px;
            font-size: 15px;
            font-weight: 700;
            cursor: pointer;
            width: 100%;
            margin-top: 10px;
            transition: background-color 0.2s;
          }
          .btn:hover {
            background-color: #cf2d42;
          }
          .error-msg {
            color: #e8384f;
            font-size: 13px;
            margin-top: 8px;
            text-align: left;
            display: none;
          }
        </style>
      </head>
      <body>
        <div class="card">
          <div style="font-size: 32px; margin-bottom: 12px;">🔑</div>
          <div class="title">Reset Password</div>
          <div class="subtitle">Enter your new secure password for FinFlow</div>
          
          <form action="/api/auth/reset-password" method="POST" onsubmit="return validateForm()">
            <input type="hidden" name="token" value="${escapedToken}">
            <input type="hidden" name="email" value="${escapedEmail}">
            
            <div class="form-group">
              <label for="password">New Password</label>
              <input type="password" id="password" name="password" required minlength="6" placeholder="Min. 6 characters">
            </div>
            
            <div class="form-group">
              <label for="confirm">Confirm Password</label>
              <input type="password" id="confirm" required placeholder="Re-type password">
            </div>
            
            <div id="error" class="error-msg">Passwords do not match.</div>
            
            <button type="submit" class="btn">Update Password</button>
          </form>
        </div>

        <script>
          function validateForm() {
            var pass = document.getElementById('password').value;
            var confirm = document.getElementById('confirm').value;
            var err = document.getElementById('error');
            if (pass !== confirm) {
              err.style.display = 'block';
              return false;
            }
            err.style.display = 'none';
            return true;
          }
        </script>
      </body>
      </html>
    `);
    }
    catch (err) {
        console.error('[GetResetPassword] Rendering error:', err.message);
        return res.status(500).send('Internal server error loading password reset form.');
    }
};
exports.getResetPassword = getResetPassword;
const postResetPassword = async (req, res) => {
    try {
        const { token, email, password } = req.body;
        if (!token || !email || !password) {
            return res.status(400).send('Missing required fields.');
        }
        if (password.length < 6) {
            return res.status(400).send('Password must be at least 6 characters.');
        }
        // Re-hash query token to match database
        const hashedToken = crypto_1.default.createHash('sha256').update(token).digest('hex');
        // Verify token validity
        const user = await prisma_1.default.user.findFirst({
            where: {
                email,
                resetToken: hashedToken,
                resetTokenExpires: {
                    gt: new Date()
                }
            }
        });
        if (!user) {
            return res.status(400).send('Invalid token or token has expired. Please request a new link.');
        }
        // Encrypt the new password
        const hashedPassword = await bcrypt_1.default.hash(password, 10);
        // Update password and clear reset token details in one query
        await prisma_1.default.user.update({
            where: { id: user.id },
            data: {
                password: hashedPassword,
                resetToken: null,
                resetTokenExpires: null
            }
        });
        // Serve a premium themed success confirmation page
        return res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Success - FinFlow</title>
        <style>
          body {
            background-color: #121212;
            color: #ffffff;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            padding: 20px;
            box-sizing: border-box;
          }
          .card {
            background-color: #1e1e1e;
            border: 1.5px solid #2d2d2d;
            border-radius: 16px;
            width: 100%;
            max-width: 400px;
            padding: 32px;
            box-shadow: 0 8px 24px rgba(0,0,0,0.5);
            text-align: center;
          }
          .title {
            font-size: 26px;
            font-weight: 700;
            margin-bottom: 6px;
            letter-spacing: -0.5px;
            color: #22c55e;
          }
          .subtitle {
            font-size: 14px;
            color: #a0a0a0;
            margin-bottom: 24px;
            line-height: 1.5;
          }
        </style>
      </head>
      <body>
        <div class="card">
          <div style="font-size: 48px; margin-bottom: 16px;">✅</div>
          <div class="title">Password Updated!</div>
          <div class="subtitle">Your password has been successfully reset. You can now close this tab, return to the FinFlow mobile app, and log in with your new password.</div>
        </div>
      </body>
      </html>
    `);
    }
    catch (err) {
        console.error('[PostResetPassword] Processing error:', err.message);
        return res.status(500).send('Internal server error updating password.');
    }
};
exports.postResetPassword = postResetPassword;
/**
 * ============================================================================
 * WORKFLOW: GOOGLE OAUTH SIGN-IN / UP SYSTEM
 * ============================================================================
 *
 * This controller handles authentication using Google Sign-In.
 *
 * HOW THE GOOGLE SIGN-IN PROCESS WORKS:
 * 1. The mobile client presents a Google Login prompt to the user.
 * 2. On success, Google returns a secure ID Token (a signed JWT) to the client.
 * 3. The client sends this ID Token to this endpoint: `POST /api/auth/google`.
 * 4. This endpoint uses Google's official public keys (via `google-auth-library`)
 *    to verify that the token is authentic, unexpired, and meant for our app.
 * 5. Once verified, we extract the user's name and email from the token payload.
 * 6. We check if a user with this email already exists in our database:
 *    - If yes: We log them in directly.
 *    - If no: We register them as a new user in the DB (generating a random
 *             password for their local profile), and our database's self-healing
 *             system will automatically create their default CASH account on first load.
 * 7. Finally, we generate our local JWT authentication token and return it
 *    to the mobile app along with the user details.
 */
const googleLogin = async (req, res) => {
    try {
        const { token } = req.body;
        if (!token) {
            return res.status(400).json({ message: 'Google ID Token is required' });
        }
        // Retrieve our Web Client ID from the environment configurations
        const clientId = process.env.GOOGLE_CLIENT_ID;
        if (!clientId) {
            console.error('[GoogleAuth] Missing GOOGLE_CLIENT_ID in server configurations.');
            return res.status(500).json({ message: 'Google Sign-In is not configured on this server.' });
        }
        // Initialize the Google OAuth Client
        const googleClient = new google_auth_library_1.OAuth2Client(clientId);
        let payload;
        try {
            // Cryptographically verify the token against Google's certificate endpoints
            const ticket = await googleClient.verifyIdToken({
                idToken: token,
                audience: clientId, // Must match our client ID
            });
            payload = ticket.getPayload();
        }
        catch (verifyErr) {
            console.warn('[GoogleAuth] Token verification failed:', verifyErr.message);
            return res.status(401).json({ message: 'Invalid or expired Google authentication token.' });
        }
        if (!payload || !payload.email) {
            return res.status(400).json({ message: 'Token payload did not return an email address.' });
        }
        const { email, name } = payload;
        // 1. Check if user already exists
        let user = await prisma_1.default.user.findUnique({ where: { email } });
        let isNewUser = false;
        if (!user) {
            isNewUser = true;
            // 2. If user does not exist, create a new profile
            console.log(`[GoogleAuth] Registering new Google user: ${email}`);
            // Since they authenticate via Google, they don't have a local password.
            // We generate a secure randomized password to satisfy DB schemas.
            const randomPassword = crypto_1.default.randomBytes(16).toString('hex');
            const hashedPassword = await bcrypt_1.default.hash(randomPassword, 10);
            user = await prisma_1.default.user.create({
                data: {
                    email,
                    name: name || email.split('@')[0],
                    password: hashedPassword,
                    isVerified: true, // Google accounts are pre-verified
                    currency: 'INR'
                }
            });
        }
        else {
            console.log(`[GoogleAuth] Logging in existing Google user: ${email}`);
        }
        // 3. Generate our local JWT login token
        const appToken = (0, jwt_1.generateToken)(user.id);
        return res.status(200).json({
            message: 'Authentication successful',
            token: appToken,
            isNewUser,
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            }
        });
    }
    catch (err) {
        console.error('[GoogleAuth] Server Error:', err.message);
        return res.status(500).json({ message: 'Server error processing Google Sign-In' });
    }
};
exports.googleLogin = googleLogin;
//# sourceMappingURL=authController.js.map