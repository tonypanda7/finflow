"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSmsStatus = exports.syncSmsService = void 0;
const smsSyncService_1 = require("../services/smsSyncService");
const prisma_1 = __importDefault(require("../services/prisma"));
const syncSmsService = async (req, res) => {
    try {
        const userId = req.userId;
        const { messages } = req.body;
        if (!Array.isArray(messages) || messages.length === 0) {
            return res.status(400).json({ message: 'No SMS messages provided' });
        }
        if (!messages.every(m => typeof m.sender === 'string' && typeof m.smsBody === 'string' && typeof m.smsId === 'string' && typeof m.timeStamp === 'number')) {
            return res.status(400).json({ message: 'Invalid message format. Expected: smsId, body, sender, timestamp' });
        }
        const result = await (0, smsSyncService_1.syncSmsForUser)(userId, messages);
        return res.status(200).json({
            message: `Processed ${messages.length} SMS messages`,
            success: result.success,
            skipped: result.skipped,
            failed: result.failed
        });
    }
    catch (error) {
        console.error('[SmsController] Sync error:', error.message);
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.syncSmsService = syncSmsService;
const getSmsStatus = async (req, res) => {
    try {
        const userId = req.userId;
        const importedSmsCount = await prisma_1.default.importedSms.count({ where: { userId } });
        const lastImported = await prisma_1.default.importedSms.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' }, select: { createdAt: true } });
        return res.status(200).json({
            importedSmsCount,
            lastSyncedAt: lastImported?.createdAt ?? null
        });
    }
    catch (error) {
        return res.status(500).json({ message: `Server error:${error}` });
    }
};
exports.getSmsStatus = getSmsStatus;
//# sourceMappingURL=smsSyncController.js.map