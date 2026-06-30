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
    return await prisma_1.default.bankAccount.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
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