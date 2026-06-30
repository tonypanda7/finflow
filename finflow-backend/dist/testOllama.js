"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const MAX_EMAIL_CHARS = 2000;
const sanitizeEmailBody = (raw) => {
    return raw
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '') // remove <style> blocks
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '') // remove <script> blocks
        .replace(/<[^>]+>/g, ' ') // strip remaining HTML tags
        .replace(/&nbsp;/gi, ' ')
        .replace(/\s+/g, ' ') // collapse whitespace
        .trim()
        .slice(0, MAX_EMAIL_CHARS);
};
const chunkPrompt = (chunk) => `
You are a financial data extractor for Indian bank emails.
Extract transaction details from each email below.
Return ONLY a valid JSON object with a "results" key containing an array, one object per email, in the same order.
No explanation, no markdown — raw JSON only.

For each email return either:
{
  "id": "<the email id>",
  "amount": <integer in paise. Rs.350.50 = 35050>,
  "type": <"INCOME" if credited/received, "EXPENSE" if debited/spent>,
  "accountNumber": <last 4 digits as string>,
  "bankName": <full bank name as string>,
  "description": <merchant name or transaction reference>,
  "dateTime": <ISO 8601 date string>,
  "balance": <available balance in paise as integer, or null if not mentioned>
}
Or if not a transaction:
{ "id": "<the email id>", "isTransaction": false }

Return format:
{ "results": [ ...one object per email... ] }

Emails:
${chunk.map((e, idx) => `--- Email ${idx + 1} (id: ${e.email_ID}) ---\n${sanitizeEmailBody(e.content)}`).join('\n\n')}
`;
async function test() {
    console.log('Ollama URL:', process.env.OLLAMA_URL);
    console.log('Ollama Model:', process.env.OLLAMA_MODEL);
    const sampleEmail = {
        email_ID: '19eb6a4117674b8f',
        content: `
        Dear Customer,
        Your Bank Account XX5678 has been debited with INR 1,500.00 on 2026-06-11 12:00:00 for shopping at Amazon.
        Your available balance is INR 25,000.00.
        Thank you,
        Test Bank
        `
    };
    const prompt = chunkPrompt([sampleEmail]);
    console.log('Prompt sent to Ollama:\n', prompt);
    try {
        console.log('Sending direct request to Ollama...');
        const response = await fetch(`${process.env.OLLAMA_URL}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: process.env.OLLAMA_MODEL,
                prompt: prompt,
                format: 'json',
                stream: false,
                options: {
                    temperature: 0,
                    num_predict: 2000
                }
            })
        });
        console.log('Response Status:', response.status);
        const raw = await response.json();
        console.log('Ollama Raw Response text:', raw.response);
        try {
            const parsed = JSON.parse(raw.response);
            console.log('Parsed JSON:', JSON.stringify(parsed, null, 2));
        }
        catch (parseErr) {
            console.error('Failed to parse Ollama response as JSON:', parseErr);
        }
    }
    catch (err) {
        console.error('Network or fetch error:', err);
    }
}
test();
//# sourceMappingURL=testOllama.js.map