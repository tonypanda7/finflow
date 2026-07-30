"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeAccount = exports.editAccount = exports.viewAccounts = exports.viewAccount = void 0;
const bankservice_1 = require("../services/bankservice");
const viewAccount = async (req, res) => {
    try {
        const userId = req.userId;
        const id = req.params.id;
        const acc = await (0, bankservice_1.viewBankAcc)(userId, id);
        if (!acc) {
            return res.status(400).json({ message: "Account not Found!" });
        }
        return res.status(200).json({ acc });
    }
    catch (error) {
        console.error('[BankController] viewAccount error:', error);
        return res.status(500).json({ message: "Server Error!" });
    }
};
exports.viewAccount = viewAccount;
const viewAccounts = async (req, res) => {
    try {
        const userId = req.userId;
        const acc = await (0, bankservice_1.viewAllBankAcc)(userId);
        return res.status(200).json({ acc });
    }
    catch (error) {
        console.error('[BankController] viewAccounts error:', error);
        return res.status(500).json({ message: "Server Error!" });
    }
};
exports.viewAccounts = viewAccounts;
const editAccount = async (req, res) => {
    try {
        const userId = req.userId;
        const id = req.params.id;
        const { bankName, accountType, accountNumber, balance, color } = req.body;
        const acc = await (0, bankservice_1.viewBankAcc)(userId, id);
        if (!acc) {
            return res.status(400).json({ message: "Account does not exist!" });
        }
        const data = {
            ...(bankName && { bankName }),
            ...(accountType && { accountType }),
            ...(accountNumber && { accountNumber }),
            ...(balance !== undefined && { balance }),
            ...(color && { color })
        };
        await (0, bankservice_1.updateAcc)(userId, id, data);
        return res.status(200).json({ message: 'Account Updated!' });
    }
    catch (error) {
        console.error('[BankController] editAccount error:', error);
        return res.status(500).json({ message: "Server Error!" });
    }
};
exports.editAccount = editAccount;
const removeAccount = async (req, res) => {
    try {
        const userId = req.userId;
        const id = req.params.id;
        const acc = await (0, bankservice_1.viewBankAcc)(userId, id);
        if (!acc) {
            return res.status(400).json({ message: "Account does not exist!" });
        }
        const hasTransaction = await (0, bankservice_1.accountHasTransactions)(id);
        if (hasTransaction) {
            return res.status(400).json({ message: "Cannot delete account with existing transactions. Delete all transactions first." });
        }
        await (0, bankservice_1.deleteAcc)(userId, id);
        return res.status(200).json({ message: 'Account deleted!' });
    }
    catch (error) {
        console.error('[BankController] removeAccount error:', error);
        return res.status(500).json({ message: "Server Error!" });
    }
};
exports.removeAccount = removeAccount;
//# sourceMappingURL=bankController.js.map