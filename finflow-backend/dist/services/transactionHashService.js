"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTransactionHash = void 0;
const crypto_1 = __importDefault(require("crypto"));
const createTransactionHash = (userId, accNum, amount, type, dateTime, description) => {
    const isDate = new Date(dateTime.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const DateString = `${isDate.getFullYear()}-${isDate.getMonth()}-${isDate.getDate()}-${isDate.getHours()}-${isDate.getMinutes()}}`;
    const accLast4 = accNum.replace(/\D/g, '').slice(-4);
    const normDescription = description.trim().toLowerCase().slice(0, 40);
    const input = `${userId}|${accLast4}|${amount}|${type}|${DateString}|${normDescription}`;
    const hash = crypto_1.default.createHash('sha256').update(input).digest('hex');
    return hash;
};
exports.createTransactionHash = createTransactionHash;
//# sourceMappingURL=transactionHashService.js.map