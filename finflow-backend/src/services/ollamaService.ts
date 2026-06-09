

export interface ParesedTransaction {
    amount: number
    type: 'INCOME' | 'EXPENSE'
    accountNumber: string
    bankName: string
    description: string
    dateTime: string
    balance: number | null
}

export interface OllamaResponse {
    isTransaction: false
}

const OLLAMA_URL = process.env.OLLAMA_URL!
const OLLAMA_MODEL = process.env.OLLAMA_MODEL!

// Strip HTML tags and collapse whitespace, then truncate to keep token count low
const MAX_EMAIL_CHARS = 2000
const sanitizeEmailBody = (raw: string): string => {
    return raw
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')   // remove <style> blocks
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '') // remove <script> blocks
        .replace(/<[^>]+>/g, ' ')                          // strip remaining HTML tags
        .replace(/&nbsp;/gi, ' ')
        .replace(/\s+/g, ' ')                              // collapse whitespace
        .trim()
        .slice(0, MAX_EMAIL_CHARS)
}

const OLLAMA_TIMEOUT_MS = 360_000 // 2 minutes per request

const prompt = (emailText: string): string => `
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
`
export const IsTransactionResult = (data: ParesedTransaction | OllamaResponse): data is OllamaResponse => {
    return ('isTransaction' in data) && (data as OllamaResponse).isTransaction === false
}

export const emailParsedWithOllama = async (email: string): Promise<ParesedTransaction | null> => {
    try {
        const sanitized = sanitizeEmailBody(email)
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), OLLAMA_TIMEOUT_MS)
        const response = await fetch(`${OLLAMA_URL}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
                model: OLLAMA_MODEL,
                prompt: prompt(sanitized),
                format: 'json',
                stream: false,
                options: {
                    temperature: 0,      // zero temperature = deterministic output
                    num_predict: 200     // limit response length, we only need small JSON
                }
            })
        })
        clearTimeout(timeout)
        if (!response.ok) {
            throw new Error(`Ollama HTTP error: ${response.status}`)
        }
        const raw = await response.json()

        const text: string = raw.response?.trim()
        if (!text) throw new Error("No response from ollama")

        const cleaned = text
            .replace(/```json/gi, '')
            .replace(/```/g, '')
            .trim()

        const parsed = JSON.parse(cleaned)

        if (IsTransactionResult(parsed)) return null

        if (typeof parsed.amount !== 'number' || !['INCOME', 'EXPENSE'].includes(parsed.type) || typeof parsed.accountNumber !== 'string' || typeof parsed.bankName !== 'string' || typeof parsed.description !== 'string' || !parsed.dateTime) {
            console.warn('Ollama returned incomplete data:', parsed)
            return null
        }

        if (parsed.amount < 100 || parsed.amount > 5000000000) {
            console.warn('Suspicious amount from Ollama:', parsed.amount)
            return null
        }

        return parsed as ParesedTransaction
    } catch (err: any) {
        console.error('Ollama parse error:', err.message)
        return null   // never crash sync because of one bad email
    }
}

export const BatchEmailParserOllama = async (emails: { email_ID: string, content: string }[]): Promise<Map<string, ParesedTransaction | null>> => {
    const batch_size = 5
    const results = new Map<string, ParesedTransaction | null>()
    const totalBatches = Math.ceil(emails.length / batch_size)

    for (let i = 0; i < emails.length; i += batch_size) {
        const batch = emails.slice(i, i + batch_size)
        const currentBatch = Math.floor(i / batch_size) + 1
        console.log(`[Ollama] Parsing batch ${currentBatch}/${totalBatches} (${batch.length} emails)...`)

        const batchPrompt = `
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
${batch.map((e, idx) => `--- Email ${idx + 1} (id: ${e.email_ID}) ---\n${sanitizeEmailBody(e.content)}`).join('\n\n')}
`
        try {
            const batchStart = Date.now()
            const controller = new AbortController()
            const timeout = setTimeout(() => controller.abort(), OLLAMA_TIMEOUT_MS)
            const response = await fetch(`${OLLAMA_URL}/api/generate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: controller.signal,
                body: JSON.stringify({
                    model: OLLAMA_MODEL,
                    prompt: batchPrompt,
                    format: 'json',
                    stream: false,
                    options: {
                        temperature: 0,      // zero temperature = deterministic output
                        num_predict: 2500    // enough tokens for batch_size * ~150 tokens per transaction
                    }
                })
            })
            clearTimeout(timeout)

            const raw = await response.json()
            const text: string = raw.response?.trim()
            const cleaned = text
                .replace(/```json/gi, '')
                .replace(/```/g, '')
                .trim()

            const parsed = JSON.parse(cleaned)
            // Support both {results:[]} wrapper (JSON mode) and raw array
            const items = Array.isArray(parsed) ? parsed : (parsed.results ?? [])
            if (Array.isArray(items)) {
                items.forEach((item: any) => {
                    if (item.isTransaction === false) {
                        results.set(item.id, null)
                    } else {
                        results.set(item.id, item)
                    }
                })
            }
            console.log(`[Ollama] Batch ${currentBatch}/${totalBatches} successfully parsed in ${((Date.now() - batchStart) / 1000).toFixed(1)}s.`)

        } catch (err: any) {
            // If batch fails, fall back to individual parsing for this chunk
            console.warn(`[Ollama] Batch ${currentBatch}/${totalBatches} parse failed, falling back to individual:`, err.message)
            for (const email of batch) {
                const result = await emailParsedWithOllama(email.content)
                results.set(email.email_ID, result)
            }
        }
        if (i + batch_size < emails.length) {
            await new Promise(resolve => setTimeout(resolve, 500))
        }
    }
    return results
}


