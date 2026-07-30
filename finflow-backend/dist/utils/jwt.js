"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyToken = exports.generateToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const jwtsercet = process.env.JWT_SECRET;
if (!jwtsercet) {
    throw new Error("FATAL: JWT_SECRET environment variable is missing inside backend configuration.");
}
const generateToken = (userId) => {
    return jsonwebtoken_1.default.sign({ userId }, jwtsercet, { expiresIn: '7d' });
};
exports.generateToken = generateToken;
const verifyToken = (token) => {
    return jsonwebtoken_1.default.verify(token, jwtsercet);
};
exports.verifyToken = verifyToken;
//# sourceMappingURL=jwt.js.map