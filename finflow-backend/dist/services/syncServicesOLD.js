"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.syncEmailforUser = exports.isBankTransaction = void 0;
const prisma_1 = __importDefault(require("./prisma"));
const ollamaService_1 = require("./ollamaService");
const gmail_1 = require("./gmail");
const index_1 = require("../index");
const isBankTransaction = (emailAddress, subject) => {
    const BANK_REGEX = /hdfc|sbi|icici|axis|kotak|yesbank|yes\.bank|indusind|idfc|pnb|baroda|unionbank|canara/i;
    const NOISE_KEYWORDS = [
        'otp', 'password', 'login', 'offer',
        'cashback', 'due', 'minimum', 'newsletter',
        'statement ready', 'reward'
    ];
    const emailAddressLOWER = emailAddress.toLowerCase();
    const subjectLOWER = subject.toLowerCase();
    const bank_result = BANK_REGEX.test(emailAddressLOWER);
    if (!bank_result)
        return false;
    const subject_result = NOISE_KEYWORDS.some(b => subjectLOWER.includes(b));
    if (subject_result)
        return false;
    return true;
};
exports.isBankTransaction = isBankTransaction;
const syncEmailforUser = async (userId) => {
    const initail = { success: 0, skipped: 0, failed: 0, error: [], stages: [] };
    console.log(`[Sync] Triggered sync for user ${userId}`);
    const linkedEmails = await prisma_1.default.linkedEmail.findMany({ where: { userId, isActive: true } });
    if (linkedEmails.length === 0) {
        console.log(`[Sync] No active linked emails found for user ${userId}`);
        return initail;
    }
    for (const linkedEmail of linkedEmails) {
        console.log(`[Sync] Starting sync process for email: ${linkedEmail.emailAddress}`);
        try {
            // Stage 1: FETCH_EMAILS
            console.log(`[Sync] [FETCH_EMAILS] Fetching emails received after: ${linkedEmail.lastSyncedAt ? linkedEmail.lastSyncedAt.toISOString() : '6 months ago'}`);
            let fetchResult;
            try {
                fetchResult = await (0, gmail_1.fetchBankEmails)(linkedEmail.accessToken, linkedEmail.refreshToken, linkedEmail.lastSyncedAt ?? undefined);
                console.log(`[Sync] [FETCH_EMAILS] Successfully fetched ${fetchResult.emails.length} emails from Gmail.`);
                initail.stages.push({
                    linkedEmail: linkedEmail.emailAddress,
                    stage: 'FETCH_EMAILS',
                    status: 'SUCCESS',
                    details: `Fetched ${fetchResult.emails.length} emails.`
                });
            }
            catch (err) {
                console.error(`[Sync] [FETCH_EMAILS] Failed to fetch emails: ${err.message}`);
                initail.stages.push({
                    linkedEmail: linkedEmail.emailAddress,
                    stage: 'FETCH_EMAILS',
                    status: 'FAILED',
                    details: `Failed to fetch: ${err.message}`
                });
                throw err;
            }
            const { emails, newAccessToken } = fetchResult;
            if (newAccessToken) {
                console.log(`[Sync] Access token refreshed. Updating token in database...`);
                await prisma_1.default.linkedEmail.update({ where: { userId, id: linkedEmail.id }, data: { accessToken: newAccessToken } });
            }
            // Stage 2: FILTER_TRANSACTIONS
            console.log(`[Sync] [FILTER_TRANSACTIONS] Running filter rules...`);
            const FilteredMail = [];
            if (emails.length === 0) {
                console.log(`[Sync] [FILTER_TRANSACTIONS] Skipped (0 emails fetched).`);
                initail.stages.push({
                    linkedEmail: linkedEmail.emailAddress,
                    stage: 'FILTER_TRANSACTIONS',
                    status: 'SKIPPED',
                    details: 'Zero emails fetched from Gmail.'
                });
                continue;
            }
            const transactionEmails = emails.filter(e => (0, exports.isBankTransaction)(e.from, e.subject));
            console.log(`[Sync] [FILTER_TRANSACTIONS] Found ${transactionEmails.length} bank transaction emails out of ${emails.length} fetched.`);
            if (transactionEmails.length === 0) {
                initail.stages.push({
                    linkedEmail: linkedEmail.emailAddress,
                    stage: 'FILTER_TRANSACTIONS',
                    status: 'SKIPPED',
                    details: 'No emails matched bank sender/subject criteria.'
                });
                continue;
            }
            for (const email of transactionEmails) {
                if (await prisma_1.default.transaction.findFirst({ where: { gmailMessageId: email.gmailId }, select: { id: true } })) {
                    initail.skipped++;
                }
                else {
                    FilteredMail.push(email);
                }
            }
            console.log(`[Sync] [FILTER_TRANSACTIONS] Duplicates check: ${FilteredMail.length} new transaction emails to parse (${initail.skipped} already exist).`);
            if (FilteredMail.length === 0) {
                initail.stages.push({
                    linkedEmail: linkedEmail.emailAddress,
                    stage: 'FILTER_TRANSACTIONS',
                    status: 'SKIPPED',
                    details: 'All matched transaction emails were already synced.'
                });
                continue;
            }
            initail.stages.push({
                linkedEmail: linkedEmail.emailAddress,
                stage: 'FILTER_TRANSACTIONS',
                status: 'SUCCESS',
                details: `Identified ${FilteredMail.length} new transaction emails to parse.`
            });
            // Stage 3: OLLAMA_PARSING
            console.log(`[Sync] [OLLAMA_PARSING] Connecting to Ollama at ${process.env.OLLAMA_URL || 'default'} to parse ${FilteredMail.length} emails using model ${process.env.OLLAMA_MODEL || 'default'}...`);
            let parsed;
            try {
                parsed = await (0, ollamaService_1.concurrentOllamaCall)(FilteredMail.map(e => ({ email_ID: e.gmailId, content: e.body })));
                console.log(`[Sync] [OLLAMA_PARSING] Successfully communicated with Ollama and parsed emails.`);
                initail.stages.push({
                    linkedEmail: linkedEmail.emailAddress,
                    stage: 'OLLAMA_PARSING',
                    status: 'SUCCESS',
                    details: `Successfully parsed ${FilteredMail.length} emails.`
                });
            }
            catch (err) {
                console.error(`[Sync] [OLLAMA_PARSING] Ollama communication/parse failed: ${err.message}`);
                initail.stages.push({
                    linkedEmail: linkedEmail.emailAddress,
                    stage: 'OLLAMA_PARSING',
                    status: 'FAILED',
                    details: `Ollama error: ${err.message}`
                });
                throw err;
            }
            // Stage 4: DATABASE_SAVE
            console.log(`[Sync] [DATABASE_SAVE] Starting to save transactions in database...`);
            let localSuccess = 0;
            let localFailed = 0;
            for (const email of FilteredMail) {
                const transaction = parsed.get(email.gmailId);
                if (!transaction) {
                    initail.skipped++;
                    console.log(`[Sync] [DATABASE_SAVE] Email ${email.gmailId} was not identified by Ollama as a transaction.`);
                    continue;
                }
                try {
                    let bankACCexists = await prisma_1.default.bankAccount.findFirst({ where: { userId, accountNumber: { endsWith: transaction.accountNumber } } });
                    if (!bankACCexists) {
                        console.log(`[Sync] [DATABASE_SAVE] Bank account ending with ${transaction.accountNumber} not found. Creating a new bank account record...`);
                        bankACCexists = await prisma_1.default.bankAccount.create({ data: { userId, accountNumber: transaction.accountNumber, bankName: transaction.bankName, accountType: 'SAVINGS', balance: transaction.balance ?? 0 } });
                    }
                    const savedTransaction = await prisma_1.default.transaction.create({
                        data: {
                            userId,
                            bankAccountId: bankACCexists.id,
                            type: transaction.type,
                            amount: transaction.amount,
                            description: transaction.description,
                            dateTime: new Date(transaction.dateTime),
                            category: 'UNIDENTIFIED',
                            categorySource: 'AI',
                            gmailMessageId: email.gmailId
                        }
                    });
                    if (transaction.balance !== null) {
                        await prisma_1.default.bankAccount.update({ where: { id: bankACCexists.id }, data: { balance: transaction.balance } });
                    }
                    index_1.io.to(userId).emit('new_transaction', {
                        transaction: savedTransaction
                    });
                    initail.success++;
                    localSuccess++;
                }
                catch (err) {
                    // One transaction failing should not stop the rest
                    initail.failed++;
                    localFailed++;
                    console.error(`[Sync] [DATABASE_SAVE] Failed to save transaction for email ${email.gmailId}: ${err.message}`);
                    initail.error.push(`Transaction save failed (${email.gmailId}): ${err.message}`);
                }
            }
            console.log(`[Sync] [DATABASE_SAVE] Saved ${localSuccess} transactions successfully (${localFailed} failed).`);
            initail.stages.push({
                linkedEmail: linkedEmail.emailAddress,
                stage: 'DATABASE_SAVE',
                status: localFailed === 0 ? 'SUCCESS' : 'FAILED',
                details: `Saved ${localSuccess} transactions successfully, ${localFailed} failed.`
            });
            await prisma_1.default.linkedEmail.update({
                where: { id: linkedEmail.id },
                data: { lastSyncedAt: new Date() }
            });
        }
        catch (err) {
            console.error(`[Sync] Sync failed for email ${linkedEmail.emailAddress}: ${err.message}`);
            // One linked email failing should not stop other linked emails
            initail.error.push(`Sync failed for ${linkedEmail.emailAddress}: ${err.message}`);
        }
    }
    index_1.io.to(userId).emit('sync_complete', {
        synced: initail.success,
        skipped: initail.skipped,
        failed: initail.failed
    });
    return initail;
};
exports.syncEmailforUser = syncEmailforUser;
//# sourceMappingURL=syncServicesOLD.js.map