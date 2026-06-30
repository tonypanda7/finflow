"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProfile = exports.updateSettings = void 0;
const prisma_1 = __importDefault(require("../services/prisma"));
// PUT /api/user/settings
const updateSettings = async (req, res) => {
    try {
        const { dailyReviewTime } = req.body;
        // Validate time format "HH:MM"
        if (dailyReviewTime !== undefined) {
            const valid = /^([01]\d|2[0-3]):([0-5]\d)$/.test(dailyReviewTime);
            if (!valid && dailyReviewTime !== null) {
                return res.status(400).json({ message: 'Invalid time format. Use HH:MM (e.g. 21:00)' });
            }
        }
        const updated = await prisma_1.default.user.update({
            where: { id: req.userId },
            data: { dailyReviewTime: dailyReviewTime ?? null },
            select: { id: true, name: true, email: true, dailyReviewTime: true }
        });
        return res.status(200).json({ message: 'Settings updated', user: updated });
    }
    catch (error) {
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.updateSettings = updateSettings;
// GET /api/user/profile
const getProfile = async (req, res) => {
    try {
        const user = await prisma_1.default.user.findUnique({
            where: { id: req.userId },
            select: { id: true, name: true, email: true, currency: true, dailyReviewTime: true, createdAt: true }
        });
        if (!user)
            return res.status(404).json({ message: 'User not found' });
        return res.status(200).json({ user });
    }
    catch (error) {
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.getProfile = getProfile;
//# sourceMappingURL=userController.js.map