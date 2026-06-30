"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StartBillReminders = exports.StartReviewNotification = exports.StartEmailSnyc = void 0;
const node_cron_1 = __importDefault(require("node-cron"));
const prisma_1 = __importDefault(require("../services/prisma"));
const SyncServices_1 = require("../services/SyncServices");
const index_1 = require("../index");
const batch_size = 5;
const batchUserSync = async (userIds, batch_size) => {
    for (let i = 0; i < userIds.length; i += batch_size) {
        const batchUsers = userIds.slice(i, i + batch_size);
        await Promise.allSettled(batchUsers.map(userId => (0, SyncServices_1.syncEmailforUser)(userId).catch(err => console.error(`Sync failed for ${userId}:`, err.message))));
    }
};
const StartEmailSnyc = () => {
    node_cron_1.default.schedule('0 */4 * * *', async () => {
        console.log('Scheduled sync started...');
        const users = await prisma_1.default.user.findMany({ select: { id: true } });
        const usersArray = users.map(u => u.id);
        await batchUserSync(usersArray, batch_size).catch(err => console.error('Cron batch error:', err.message));
    });
};
exports.StartEmailSnyc = StartEmailSnyc;
const StartReviewNotification = () => {
    node_cron_1.default.schedule('* * * * *', async () => {
        const now = new Date();
        const hour = String(now.getHours()).padStart(2, '0');
        const min = String(now.getMinutes()).padStart(2, '0');
        const time = `${hour}:${min}`;
        const users = await prisma_1.default.user.findMany({ where: { dailyReviewTime: time }, select: { id: true } });
        for (const { id: userId } of users) {
            const count = await prisma_1.default.transaction.count({ where: { userId, needsReview: true } });
            if (count === 0)
                continue;
            // Emit via Socket.io — React Native listens for this event
            index_1.io.to(userId).emit('review_reminder', {
                count,
                message: `You have ${count} transaction${count > 1 ? 's' : ''} to review`
            });
            console.log(`[Review] Sent review reminder to ${userId} — ${count} pending`);
        }
    });
};
exports.StartReviewNotification = StartReviewNotification;
const StartBillReminders = () => {
    // Runs every day at 9 AM
    node_cron_1.default.schedule('0 9 * * *', async () => {
        console.log('[Bills] Running bill reminder check...');
        const now = new Date();
        const in3Days = new Date();
        in3Days.setDate(in3Days.getDate() + 3);
        // Find all unpaid bills due within next 3 days (per each bill's reminderDays setting)
        const bills = await prisma_1.default.bill.findMany({
            where: {
                isPaid: false,
                reminderSent: false,
                dueDate: { lte: in3Days, gte: now }
            },
            include: { user: { select: { id: true } } }
        });
        for (const bill of bills) {
            const msUntilDue = bill.dueDate.getTime() - now.getTime();
            const daysUntil = Math.ceil(msUntilDue / (1000 * 60 * 60 * 24));
            if (daysUntil > bill.reminderDays)
                continue;
            index_1.io.to(bill.user.id).emit('bill_reminder', {
                billId: bill.id,
                name: bill.name,
                amount: bill.amount,
                dueDate: bill.dueDate,
                daysUntil,
                message: `Your bill "${bill.name}" is due in ${daysUntil} day${daysUntil !== 1 ? 's' : ''}`
            });
            // Mark reminder as sent so we don't spam
            await prisma_1.default.bill.update({
                where: { id: bill.id },
                data: { reminderSent: true }
            });
        }
        console.log(`[Bills] Sent reminders for ${bills.length} bills`);
    });
};
exports.StartBillReminders = StartBillReminders;
//# sourceMappingURL=emailSyncJobs.js.map