"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.setPrimaryEmail = exports.getLinkedEmails = exports.saveLinkedEmail = exports.updateAcesstoken = exports.existing = void 0;
const prisma_1 = __importDefault(require("./prisma"));
// Save a newly connected email
const existing = async (userId, emailAddress) => {
    const existing = await prisma_1.default.linkedEmail.findFirst({ where: { userId, emailAddress } });
    if (existing) {
        return existing.id;
    }
    else {
        return null;
    }
};
exports.existing = existing;
const updateAcesstoken = async (id, accessToken, refreshToken) => {
    return await prisma_1.default.linkedEmail.updateMany({ where: { id }, data: { accessToken, ...(refreshToken && refreshToken.trim() !== '' && { refreshToken }), isActive: true } });
};
exports.updateAcesstoken = updateAcesstoken;
const saveLinkedEmail = async (userId, emailAddress, provider, accessToken, refreshToken) => {
    const count = await prisma_1.default.linkedEmail.count({ where: { userId } });
    return prisma_1.default.linkedEmail.create({ data: { userId, emailAddress, provider, accessToken, refreshToken: refreshToken ?? '', isPrimary: count === 0 } });
};
exports.saveLinkedEmail = saveLinkedEmail;
const getLinkedEmails = async (userId) => {
    return await prisma_1.default.linkedEmail.findMany({ where: { userId }, select: { id: true, emailAddress: true, provider: true, isActive: true, isPrimary: true, lastSyncedAt: true } });
};
exports.getLinkedEmails = getLinkedEmails;
const setPrimaryEmail = async (userId, email) => {
    return await prisma_1.default.$transaction([
        prisma_1.default.linkedEmail.updateMany({ where: { userId }, data: { isPrimary: false } }),
        prisma_1.default.linkedEmail.update({ where: { userId, id: email }, data: { isPrimary: true } })
    ]);
};
exports.setPrimaryEmail = setPrimaryEmail;
//# sourceMappingURL=linkedEmailServices.js.map