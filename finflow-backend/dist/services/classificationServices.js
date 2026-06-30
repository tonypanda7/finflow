"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BulkUpdate = exports.UserUpdateCategory = exports.classifyTransaction = exports.upiCategoryIdentifier = exports.extractIdentifier = void 0;
const prisma_1 = __importDefault(require("./prisma"));
const ollamaService_1 = require("./ollamaService");
const extractIdentifier = (description) => {
    const identifier = description.match(/([a-zA-Z0-9._-]+@[a-zA-Z]+)/i);
    if (identifier)
        return identifier[1].toLowerCase();
    return description
        .toUpperCase()
        .replace(/^(UPI|NEFT|RTGS|IMPS|POS|ATM|EMI|SI|ACH|NACH)[\/\-\s]*/i, '')
        .replace(/\s+\d{6,}.*$/, '') // trailing reference numbers
        .replace(/[^A-Z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .split(' ')
        .slice(0, 3) // first 3 words — core merchant name
        .join(' ');
};
exports.extractIdentifier = extractIdentifier;
const upiCategoryIdentifier = (upi) => {
    const isUPI = /^[a-zA-Z0-9._-]+@[a-zA-Z]+$/.test(upi);
    if (isUPI) {
        return /^\d{10}@/.test(upi) ? 'UPI_PERSON' : 'UPI_MERCHANT';
    }
    if (/^\d+$/.test(upi))
        return 'REFERENCE';
    return 'MERCHANT_NAME';
};
exports.upiCategoryIdentifier = upiCategoryIdentifier;
const classifyTransaction = async (userId, transactionId, description) => {
    const identifier = (0, exports.extractIdentifier)(description);
    const identifierType = (0, exports.upiCategoryIdentifier)(identifier);
    // priority 1 : personal history
    const personalHistory = await prisma_1.default.userCategoryHistory.findFirst({ where: { identifier, userId } });
    if (personalHistory) {
        await prisma_1.default.transaction.update({ where: { id: transactionId }, data: {
                category: personalHistory.category,
                categorySource: personalHistory.source,
                categoryConfidence: 1.0,
                needsReview: false,
                reviewReason: null
            } });
        await prisma_1.default.userCategoryHistory.update({ where: { id: personalHistory.id }, data: { useCount: { increment: 1 } } });
        return;
    }
    // ── Step 2: Skip Ollama for personal/reference identifiers ───────────────
    // No point asking Ollama to classify "9876543210@ybl" — it has no signal
    if (identifierType === 'UPI_PERSON' || identifierType === 'REFERENCE') {
        await prisma_1.default.transaction.update({
            where: { id: transactionId },
            data: {
                category: identifierType === 'UPI_PERSON' ? 'TRANSFER' : 'UNIDENTIFIED',
                needsReview: true,
                reviewReason: identifierType === 'UPI_PERSON' ? 'Clarification on transfer and reason' : 'UNIDENTIFIED'
            }
        });
        return;
    }
    try {
        const AiResult = await (0, ollamaService_1.classifyOllama)(description);
        if (!AiResult) {
            await prisma_1.default.transaction.update({ where: { id: transactionId }, data: {
                    category: "UNIDENTIFIED",
                    needsReview: true,
                    reviewReason: 'Ai not able to Classify'
                } });
            return;
        }
        const needsReview = AiResult.ConfidenceScore < 0.7 || AiResult.category === 'UNIDENTIFIED';
        await prisma_1.default.transaction.update({ where: { id: transactionId }, data: {
                category: AiResult.category,
                categorySource: 'AI',
                categoryConfidence: AiResult.ConfidenceScore,
                needsReview,
                reviewReason: needsReview ? 'LOW_Confidence' : null
            } });
        upsertUserTable(userId, identifier, identifierType, AiResult.category, 'AI');
    }
    catch (err) {
        console.warn(`[Classification] Failed for ${transactionId}:`, err.message);
        await prisma_1.default.transaction.update({
            where: { id: transactionId },
            data: { category: 'UNIDENTIFIED', needsReview: true, reviewReason: 'UNIDENTIFIED' }
        });
    }
};
exports.classifyTransaction = classifyTransaction;
//Helper
const UserUpdateCategory = async (userId, category, transactionId, ApplyToAll) => {
    const transaction = await prisma_1.default.transaction.findFirst({ where: { id: transactionId } });
    if (!transaction) {
        throw new Error('transaction does not exist!');
    }
    await prisma_1.default.transaction.update({ where: { id: transactionId }, data: {
            category,
            categorySource: "MANUAL",
            categoryConfidence: 1,
            needsReview: false,
            reviewReason: null
        } });
    const identifier = (0, exports.extractIdentifier)(transaction.description);
    const identifierCategory = (0, exports.upiCategoryIdentifier)(identifier);
    await upsertUserTable(userId, identifier, identifierCategory, category, 'MANUAL');
    if (!ApplyToAll)
        return { updated: 1 };
    (0, exports.BulkUpdate)(userId, identifier, transactionId, category).catch(err => console.error('[Classification] Bulk update failed:', err.message));
    return { updated: 1 };
};
exports.UserUpdateCategory = UserUpdateCategory;
const BulkUpdate = async (userId, identifier, excludeTransactionId, newCategory) => {
    const result = await prisma_1.default.transaction.updateMany({
        where: { userId, id: { not: excludeTransactionId }, description: { contains: identifier, mode: 'insensitive' } },
        data: { category: newCategory, categorySource: 'MANUAL', categoryConfidence: 1, needsReview: false, reviewReason: null }
    });
    console.log(`[Classification] Bulk updated ${result.count} transactions → ${newCategory}`);
};
exports.BulkUpdate = BulkUpdate;
const upsertUserTable = async (userId, identifier, identifierType, category, source) => {
    await prisma_1.default.userCategoryHistory.upsert({
        where: { userId_identifier: { userId, identifier } },
        create: { userId, identifier, identifierType, category, source, useCount: 1 },
        update: { category, source, useCount: { increment: 1 }, updatedAt: new Date() }
    });
};
//# sourceMappingURL=classificationServices.js.map