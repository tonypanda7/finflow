"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.accountHasTransactions = exports.deleteAcc = exports.updateAcc = exports.viewBankAcc = exports.viewAllBankAcc = exports.createBankAccount = void 0;
const prisma_1 = __importDefault(require("./prisma"));
const createBankAccount = async (userId, bankName, accountType, accountNumber, balance, color) => {
    return await prisma_1.default.bankAccount.create({ data: { userId, bankName, accountType, accountNumber, balance, color } });
};
exports.createBankAccount = createBankAccount;
const viewAllBankAcc = async (userId) => {
    const accounts = await prisma_1.default.bankAccount.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
    // Self-healing check: Ensure every user has a default Cash Wallet account
    const hasCash = accounts.some(acc => acc.accountType === 'CASH');
    if (!hasCash) {
        try {
            const defaultCash = await prisma_1.default.bankAccount.create({
                data: {
                    userId,
                    bankName: 'Cash Wallet',
                    accountType: 'CASH',
                    accountNumber: 'CASH_WALLET',
                    balance: 0,
                    color: '#22c55e', // Green
                }
            });
            accounts.push(defaultCash);
        }
        catch (err) {
            console.warn('[BankService] Failed to create default Cash Wallet:', err.message);
        }
    }
    return accounts;
};
exports.viewAllBankAcc = viewAllBankAcc;
const viewBankAcc = async (userId, id) => {
    return await prisma_1.default.bankAccount.findMany({ where: { userId, id } });
};
exports.viewBankAcc = viewBankAcc;
const updateAcc = async (userId, id, data) => {
    return await prisma_1.default.bankAccount.updateMany({ where: { userId, id }, data });
};
exports.updateAcc = updateAcc;
const deleteAcc = async (userId, id) => {
    return await prisma_1.default.bankAccount.deleteMany({ where: { userId, id } });
};
exports.deleteAcc = deleteAcc;
const accountHasTransactions = async (accountId) => {
    const count = await prisma_1.default.transaction.count({
        where: { bankAccountId: accountId }
    });
    return count > 0; // returns true if transactions exist
};
exports.accountHasTransactions = accountHasTransactions;
//# sourceMappingURL=bankservice.js.map