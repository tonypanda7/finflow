"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteTransaction = exports.editTransaction = exports.getOneTransaction = exports.getTransactions = exports.createTransaction = void 0;
const prisma_1 = __importDefault(require("./prisma"));
const createTransaction = async (userId, bankAccountId, type, amount, description, dateTime, note) => {
    return await prisma_1.default.transaction.create({ data: { userId, bankAccountId, type, amount, description, dateTime, note } });
};
exports.createTransaction = createTransaction;
const getTransactions = async (userId, limit, offset) => {
    return await prisma_1.default.transaction.findMany({
        where: { userId },
        orderBy: { dateTime: 'desc' },
        take: limit,
        skip: offset,
        include: {
            bankAccount: { select: { bankName: true, accountType: true } }
        }
    });
};
exports.getTransactions = getTransactions;
const getOneTransaction = async (userId, id) => {
    return await prisma_1.default.transaction.findMany({
        where: { userId, id },
        orderBy: { dateTime: 'desc' },
        include: {
            bankAccount: { select: { bankName: true, accountType: true } }
        }
    });
};
exports.getOneTransaction = getOneTransaction;
const editTransaction = async (transactionId, userId, data) => {
    return await prisma_1.default.transaction.updateMany({ where: { id: transactionId, userId }, data });
};
exports.editTransaction = editTransaction;
const deleteTransaction = async (transactionId, userId) => {
    return await prisma_1.default.transaction.deleteMany({ where: { id: transactionId, userId } });
};
exports.deleteTransaction = deleteTransaction;
//# sourceMappingURL=transactionService.js.map