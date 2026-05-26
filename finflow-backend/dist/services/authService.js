"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyPassword = exports.createUser = exports.findUserByEmail = void 0;
const prisma_js_1 = __importDefault(require("./prisma.js"));
const bcrypt_1 = __importDefault(require("bcrypt"));
const findUserByEmail = async (email) => {
    return await prisma_js_1.default.user.findUnique({
        where: { email }
    });
};
exports.findUserByEmail = findUserByEmail;
const createUser = async (name, email, password) => {
    const hashedpass = await bcrypt_1.default.hash(password, 10);
    return await prisma_js_1.default.user.create({
        data: {
            name, email, password: hashedpass, isVerified: false, currency: 'INR'
        }
    });
};
exports.createUser = createUser;
const verifyPassword = async (plainPassword, hashedPassword) => {
    return await bcrypt_1.default.compare(plainPassword, hashedPassword);
};
exports.verifyPassword = verifyPassword;
//# sourceMappingURL=authService.js.map