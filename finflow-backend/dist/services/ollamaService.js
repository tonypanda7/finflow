"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.classifyOllama = exports.concurrentOllamaCall = exports.chunk_prompt_call = exports.single_prompt_call = exports.CallOllama = exports.IsTransactionResult = void 0;
const OLLAMA_URL = process.env.OLLAMA_URL;
const OLLAMA_MODEL = process.env.OLLAMA_MODEL;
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
const OLLAMA_TIMEOUT_MS = 360000; // 2 minutes per request
const SinglePrompt = (emailText) => `
You are a financial data extractor for Indian bank emails.
Extract transaction details and return ONLY valid JSON, nothing else.
No explanation, no markdown, no code blocks — raw JSON only.

If this is a transaction email return:
{
  "amount": <integer in paise. Rs.350.50 = 35050>,
  "type": <"INCOME" if credited/received, "EXPENSE" if debited/spent>,
  "accountNumber": <last 4 digits as string>,
  "bankName": <full bank name as string>,
  "description": <merchant name or transaction reference>,
  "dateTime": <ISO 8601 date string>,
  "balance": <available balance in paise as integer, or null if not mentioned>
}

If this is NOT a transaction email return:
{"isTransaction": false}

Rules:
- amount must always be a positive integer in paise
- dateTime must always be valid ISO 8601
- accountNumber must always be exactly 4 digit string
- never include rupee symbols in any field
- description should be the merchant or reference, keep it short

Email:
${emailText}
`;
const chunkPrompt = (chunk) => `
You are a financial data extractor for Indian bank emails.
Extract transaction details from each email below.
Return ONLY a valid JSON object with a "results" key containing an array, one object per email, in the same order.
No explanation, no markdown — raw JSON only.

For each email return either:
{
  "id": "<the email id>",
  "amount": <integer in paise>,
  "type": <"INCOME" or "EXPENSE">,
  "accountNumber": <last 4 digits string>,
  "bankName": <string>,
  "description": <merchant or reference>,
  "dateTime": <ISO 8601 string>,
  "balance": <paise integer or null>
}
Or if not a transaction:
{ "id": "<the email id>", "isTransaction": false }

Return format:
{ "results": [ ...one object per email... ] }

Emails:
${chunk.map((e, idx) => `--- Email ${idx + 1} (id: ${e.email_ID}) ---\n${sanitizeEmailBody(e.content)}`).join('\n\n')}
`;
const IsTransactionResult = (data) => {
    return ('isTransaction' in data) && data.isTransaction === false;
};
exports.IsTransactionResult = IsTransactionResult;
const is_response_valid = (parsed) => {
    if ((0, exports.IsTransactionResult)(parsed))
        return null;
    if (typeof parsed.amount !== 'number' || !['INCOME', 'EXPENSE'].includes(parsed.type) || typeof parsed.accountNumber !== 'string' || typeof parsed.bankName !== 'string' || typeof parsed.description !== 'string' || !parsed.dateTime) {
        console.warn('Ollama returned incomplete data:', parsed);
        return null;
    }
    if (parsed.amount < 100 || parsed.amount > 5000000000) {
        console.warn('Suspicious amount from Ollama:', parsed.amount);
        return null;
    }
    return parsed;
};
const CallOllama = async (prompt, max_tokens) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), OLLAMA_TIMEOUT_MS);
    const response = await fetch(`${OLLAMA_URL}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
            model: OLLAMA_MODEL,
            prompt: prompt,
            format: 'json',
            stream: false,
            options: {
                temperature: 0, // zero temperature = deterministic output
                num_predict: max_tokens // limit response length, we only need small JSON
            }
        })
    });
    clearTimeout(timeout);
    if (!response.ok) {
        throw new Error(`Ollama HTTP error: ${response.status}`);
    }
    const raw = await response.json();
    const text = raw.response?.trim();
    if (!text)
        throw new Error("No response from ollama");
    if (!text) {
        throw new Error('Empty response from Ollama');
    }
    const cleaned = text
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim();
    const parsed = JSON.parse(cleaned);
    return parsed;
};
exports.CallOllama = CallOllama;
const single_prompt_call = async (email) => {
    const sanitized = sanitizeEmailBody(email);
    const prompt = SinglePrompt(sanitized);
    try {
        const parsed = await (0, exports.CallOllama)(prompt, 200);
        const validated_response = is_response_valid(parsed);
        if (validated_response === null) {
            return null;
        }
        return validated_response;
    }
    catch (err) {
        console.warn('Single parse failed:', err.message);
        throw err;
    }
};
exports.single_prompt_call = single_prompt_call;
const chunk_prompt_call = async (emails) => {
    const prompt = chunkPrompt(emails);
    const results = new Map();
    try {
        const parsed = await (0, exports.CallOllama)(prompt, 400);
        const items = Array.isArray(parsed) ? parsed : parsed.results;
        if (!Array.isArray(items))
            throw new Error('Response is not array');
        if (Array.isArray(items)) {
            items.forEach((item) => {
                if (item.isTransaction === false) {
                    results.set(item.id, null);
                }
                else {
                    const validated = is_response_valid(item);
                    results.set(item.id, validated);
                }
            });
        }
    }
    catch (err) {
        console.warn(`Chunk failed, falling back to single:`, err.message);
        for (const email of emails) {
            const result = await (0, exports.single_prompt_call)(email.content);
            results.set(email.email_ID, result);
        }
    }
    return results;
};
exports.chunk_prompt_call = chunk_prompt_call;
const concurrentOllamaCall = async (emails, onchunkparsed) => {
    const results = new Map();
    const chunk_size = 2;
    const concurrency = 1;
    const chunk = [];
    for (let i = 0; i < emails.length; i += chunk_size) {
        chunk.push(emails.slice(i, i + chunk_size));
    }
    let array_index = 0;
    const work = async () => {
        while (true) {
            const index = array_index++;
            if (index >= chunk.length)
                return;
            const chunkAtIndex = chunk[index];
            const parsed = await (0, exports.chunk_prompt_call)(chunkAtIndex);
            parsed.forEach((value, key) => {
                results.set(key, value);
            });
            if (onchunkparsed) {
                await onchunkparsed(parsed);
            }
        }
    };
    const workers = Array.from({ length: Math.min(concurrency, chunk_size) }, () => work());
    await Promise.all(workers);
    return results;
};
exports.concurrentOllamaCall = concurrentOllamaCall;
const classifyOllama = async (description) => {
    const validCategories = ['FOOD', 'TRANSPORT', 'SHOPPING', 'HEALTH', 'UTILITIES', 'ENTERTAINMENT', 'SALARY', 'INVESTMENT', 'OTHER', 'UNIDENTIFIED', 'TRANSFER'];
    const categoryPrompt = `
    You are a financial transaction classifier for Indian users.
    Classify this transaction into exactly one category.
    Return ONLY valid JSON, no explanation, no markdown.

    Valid categories: ${validCategories.join(', ')}

    Return:
    {
    "category": "<one of the valid categories above>",
    "confidence": <float 0.0 to 1.0>
    }

    Transaction: "${sanitizeEmailBody(description)}"
    `;
    try {
        const result = await (0, exports.CallOllama)(categoryPrompt, 25);
        if (!result || !validCategories.includes(result.category)) {
            return null;
        }
        if (typeof result.confidence !== 'number')
            return null;
        return { category: result.category, ConfidenceScore: Math.min(1, Math.max(result.confidence, 0)) };
    }
    catch (err) {
        console.warn('[Ollama] Category classification failed:', err.message);
        return null;
    }
};
exports.classifyOllama = classifyOllama;
//# sourceMappingURL=ollamaService.js.map