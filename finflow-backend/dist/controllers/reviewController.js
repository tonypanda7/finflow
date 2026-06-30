"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getReviewCount = exports.correctCategory = exports.getReviewQueue = void 0;
const client_1 = require("@prisma/client");
const prisma_1 = __importDefault(require("../services/prisma"));
const classificationServices_1 = require("../services/classificationServices");
const getReviewQueue = async (req, res) => {
    try {
        const userId = req.userId;
        const transactions = await prisma_1.default.transaction.findMany({ where: { userId, needsReview: true },
            orderBy: { dateTime: 'desc' },
            include: { bankAccount: { select: { bankName: true, accountType: true } } },
            take: 50 });
        return res.status(200).json({
            transactions,
            count: transactions.length
        });
    }
    catch (error) {
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.getReviewQueue = getReviewQueue;
const correctCategory = async (req, res) => {
    try {
        const userId = req.userId;
        const id = req.params.id;
        const { category, ApplyToAll } = req.body;
        const validCategories = Object.values(client_1.Category).filter(c => c !== 'UNIDENTIFIED');
        if (!category || !validCategories.includes(category)) {
            return res.status(400).json({
                message: `Invalid category. Must be one of: ${validCategories.join(', ')}`
            });
        }
        const result = await (0, classificationServices_1.UserUpdateCategory)(userId, category, id, ApplyToAll);
        return res.status(200).json({
            message: ApplyToAll
                ? 'Category updated. All similar past transactions are being updated in the background.'
                : 'Category updated.',
            ...result
        });
    }
    catch (err) {
        if (err.message === 'Transaction not found') {
            return res.status(404).json({ message: 'Transaction not found' });
        }
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.correctCategory = correctCategory;
const getReviewCount = async (req, res) => {
    try {
        const userId = req.userId;
        const transactionsCount = await prisma_1.default.transaction.count({ where: { userId, needsReview: true } });
        return res.status(200).json({
            transactionsCount
        });
    }
    catch (error) {
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.getReviewCount = getReviewCount;
//# sourceMappingURL=reviewController.js.map