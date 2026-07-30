"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeTransactions = exports.updateTransactions = exports.viewTransaction = exports.viewTransactions = exports.addTransaction = void 0;
const transactionService_1 = require("../services/transactionService");
const goalService_1 = require("../services/goalService");
const classificationServices_1 = require("../services/classificationServices");
const addTransaction = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(400).json({ message: "Invalid token" });
        }
        const userId = req.userId;
        const { bankAccountId, type, amount, description, dateTime, note } = req.body;
        if (!bankAccountId || !type || !amount || !description || !dateTime) {
            return res.status(400).json({ message: "All Fields are Required!" });
        }
        if (!['INCOME', 'EXPENSE', 'TRANSFER'].includes(type)) {
            return res.status(400).json({ message: "Invalid Type" });
        }
        if (!Number.isInteger(amount) || amount < 0) {
            return res.status(400).json({ message: "Invalid Amount" });
        }
        const Transaction = await (0, transactionService_1.createTransaction)(userId, bankAccountId, type, amount, description, new Date(dateTime), note);
        (0, classificationServices_1.classifyTransaction)(userId, Transaction.id, Transaction.description).catch(err => console.warn(`[Transaction] Classification failed for ${Transaction.id}: ${err.message}`));
        const goalWarnings = Transaction.type === 'EXPENSE'
            ? await (0, goalService_1.getGoalImpactWarning)(userId, Transaction.amount).catch(() => [])
            : [];
        return res.status(201).json({ message: "Transaction added", Transaction, goalWarnings });
    }
    catch (error) {
        console.error('[TransactionController] addTransaction error:', error);
        return res.status(500).json({ message: "Server Error!!!" });
    }
};
exports.addTransaction = addTransaction;
const viewTransactions = async (req, res) => {
    try {
        const userId = req.userId;
        const limit = 20;
        const page = parseInt(req.query.page) || 1;
        const days = req.query.days ? parseInt(req.query.days) : undefined;
        const Transaction = await (0, transactionService_1.getTransactions)(userId, limit, (page - 1) * limit, days);
        res.status(200).json({
            Transaction, page, limit
        });
    }
    catch (error) {
        return res.status(500).json({ message: "Server Error!!" });
    }
};
exports.viewTransactions = viewTransactions;
const viewTransaction = async (req, res) => {
    try {
        const userId = req.userId;
        const id = req.params.id;
        const Transaction = await (0, transactionService_1.getOneTransaction)(userId, id);
        if (!Transaction) {
            return res.status(404).json({ message: 'Transaction not found' });
        }
        return res.status(200).json({ Transaction });
    }
    catch (error) {
        return res.status(500).json({ message: "Server Error!!" });
    }
};
exports.viewTransaction = viewTransaction;
const updateTransactions = async (req, res) => {
    try {
        const userId = req.userId;
        const id = req.params.id;
        const { amount, description, dateTime, category, note } = req.body;
        const Transaction = await (0, transactionService_1.getOneTransaction)(userId, id);
        if (!Transaction) {
            return res.status(404).json({ message: 'Transaction not existing' });
        }
        const updateData = {
            ...(amount && { amount }),
            ...(description && { description }),
            ...(dateTime && { dateTime: new Date(dateTime) }),
            ...(note && { note }),
            ...(category && { category, categorySource: 'MANUAL' })
        };
        await (0, transactionService_1.editTransaction)(id, userId, updateData);
        res.status(200).json({ message: 'transaction updated!' });
    }
    catch (error) {
        return res.status(500).json({ message: "Server Error!!" });
    }
};
exports.updateTransactions = updateTransactions;
const removeTransactions = async (req, res) => {
    try {
        const userId = req.userId;
        const id = req.params.id;
        const Transaction = await (0, transactionService_1.getOneTransaction)(userId, id);
        if (!Transaction) {
            return res.status(404).json({ message: 'Transaction not found' });
        }
        await (0, transactionService_1.deleteTransaction)(id, userId);
        return res.status(200).json({ message: 'Transaction Deleted!' });
    }
    catch (error) {
        return res.status(500).json({ message: "Server Error!!" });
    }
};
exports.removeTransactions = removeTransactions;
//# sourceMappingURL=transactionController.js.map