"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendResetPasswordEmail = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
/**
 * ============================================================================
 * WORKFLOW: FORGOT PASSWORD EMAIL DISPATCH SYSTEM
 * ============================================================================
 *
 * This service handles sending password reset emails using Nodemailer.
 *
 * HOW THE EMAIL LINK RESET WORKS:
 * 1. The user requests a password reset by providing their email in the app.
 * 2. The backend generates a secure raw token, hashes it, and saves it in the DB.
 * 3. This service sends a plain-text token inside a URL to the user's email inbox.
 * 4. Clicking the link takes the user to a secure HTML form hosted on our backend
 *    where they submit their new password.
 *
 * LOCAL TESTING / FAILSAFE METHOD:
 * - If the environment variables for SMTP are not configured, this service will
 *   output the reset link directly to the console terminal.
 * - This allows developers to test the full forgot password workflow locally
 *   without setting up a real mail client or mock SMTP server (like Mailtrap).
 */
// Setup nodemailer transporter using environment configurations
const getTransporter = () => {
    const host = process.env.SMTP_HOST;
    const port = parseInt(process.env.SMTP_PORT || '2525');
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    if (!host || !user || !pass) {
        console.warn('[EmailService] SMTP configurations are missing. Reset emails will fallback to printing in console.');
        return null;
    }
    return nodemailer_1.default.createTransport({
        host,
        port,
        secure: port === 465, // True for 465, false for others
        auth: {
            user,
            pass
        }
    });
};
/**
 * Sends a stylized HTML and plain-text password reset email to the user.
 *
 * @param to - The recipient's email address
 * @param resetLink - The full URL containing the token and email query parameters
 */
const sendResetPasswordEmail = async (to, resetLink) => {
    const transporter = getTransporter();
    // Stylized HTML template matching the FinFlow theme (Red/Charcoal/White)
    const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e1e1e1; border-radius: 12px; background-color: #ffffff;">
      <div style="text-align: center; border-bottom: 2px solid #e8384f; padding-bottom: 15px; margin-bottom: 20px;">
        <h2 style="color: #1a1a1a; margin: 0; font-size: 24px; letter-spacing: -0.5px;">FinFlow</h2>
        <p style="color: #666666; margin: 5px 0 0 0; font-size: 14px;">Your AI Personal Finance Companion</p>
      </div>
      <p style="font-size: 16px; color: #333333; line-height: 1.5;">Hello,</p>
      <p style="font-size: 16px; color: #333333; line-height: 1.5;">We received a request to reset the password for your FinFlow account. Click the button below to choose a new password. This link is valid for <strong>1 hour</strong>.</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${resetLink}" target="_blank" style="background-color: #e8384f; color: #ffffff; padding: 14px 28px; text-decoration: none; font-size: 16px; font-weight: bold; border-radius: 8px; display: inline-block;">Reset Password</a>
      </div>
      <p style="font-size: 14px; color: #666666; line-height: 1.5; margin-top: 20px;">If the button above does not work, copy and paste the following link into your browser:</p>
      <p style="font-size: 14px; color: #e8384f; word-break: break-all; line-height: 1.5; background-color: #fcfcfc; padding: 10px; border-radius: 6px; border: 1px dashed #dddddd;">
        <a href="${resetLink}" style="color: #e8384f; text-decoration: none;">${resetLink}</a>
      </p>
      <p style="font-size: 14px; color: #888888; line-height: 1.5; margin-top: 30px; border-top: 1px solid #eeeeee; padding-top: 15px;">
        If you did not request this, you can safely ignore this email. Your password will remain unchanged.
      </p>
    </div>
  `;
    const textContent = `
FinFlow - Password Reset Request

Hello,

We received a request to reset your password. You can choose a new password by copy-pasting the following link into your browser:

${resetLink}

This link is valid for 1 hour. If you did not request this, please ignore this email.
  `;
    if (!transporter) {
        // Failsafe console warning: prints reset URL directly to terminal for local debugging
        console.log('\n======================================================');
        console.log('[LOCAL DEVELOPER NOTICE] Forgot Password link generated:');
        console.log(`Recipient: ${to}`);
        console.log(`Reset Link: ${resetLink}`);
        console.log('======================================================\n');
        return true;
    }
    try {
        await transporter.sendMail({
            from: '"FinFlow Accounts" <accounts@finflow.com>',
            to,
            subject: '🔑 Reset Your FinFlow Password',
            text: textContent,
            html: htmlContent
        });
        console.log(`[EmailService] Reset email successfully dispatched to: ${to}`);
        return true;
    }
    catch (err) {
        console.error(`[EmailService] Failed to send email to ${to}:`, err.message);
        return false;
    }
};
exports.sendResetPasswordEmail = sendResetPasswordEmail;
//# sourceMappingURL=emailService.js.map