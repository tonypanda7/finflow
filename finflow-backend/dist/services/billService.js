"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getBillsForCalendar = exports.markBillPaid = exports.getUserBills = exports.createBill = exports.calculateNextDueDate = void 0;
const prisma_1 = __importDefault(require("./prisma"));
// Calculate the next due date based on frequency
const calculateNextDueDate = (currentDue, frequency) => {
    const next = new Date(currentDue);
    switch (frequency) {
        case 'DAILY':
            next.setDate(next.getDate() + 1);
            break;
        case 'WEEKLY':
            next.setDate(next.getDate() + 7);
            break;
        case 'MONTHLY':
            next.setMonth(next.getMonth() + 1);
            break;
        case 'YEARLY':
            next.setFullYear(next.getFullYear() + 1);
            break;
    }
    return next;
};
exports.calculateNextDueDate = calculateNextDueDate;
const createBill = async (userId, name, amount, dueDate, frequency, description, reminderDays) => {
    return prisma_1.default.bill.create({
        data: { userId, name, amount, dueDate, frequency, description, reminderDays }
    });
};
exports.createBill = createBill;
const getUserBills = async (userId) => {
    const bills = await prisma_1.default.bill.findMany({
        where: { userId },
        orderBy: { dueDate: 'asc' }
    });
    const now = new Date();
    return bills.map(bill => {
        const msUntilDue = bill.dueDate.getTime() - now.getTime();
        const daysUntil = Math.ceil(msUntilDue / (1000 * 60 * 60 * 24));
        const isOverdue = !bill.isPaid && daysUntil < 0;
        return {
            ...bill,
            daysUntilDue: daysUntil,
            isOverdue,
            status: bill.isPaid ? 'PAID' : isOverdue ? 'OVERDUE' : daysUntil <= bill.reminderDays ? 'DUE_SOON' : 'UPCOMING'
        };
    });
};
exports.getUserBills = getUserBills;
// Mark bill as paid + create next instance for recurring bills
const markBillPaid = async (billId, userId) => {
    const bill = await prisma_1.default.bill.findFirst({ where: { id: billId, userId } });
    if (!bill)
        throw new Error('Bill not found');
    const nextDueDate = (0, exports.calculateNextDueDate)(bill.dueDate, bill.frequency);
    // Atomic: mark this as paid + create next instance
    await prisma_1.default.$transaction([
        prisma_1.default.bill.update({
            where: { id: billId },
            data: { isPaid: true, lastPaidAt: new Date() }
        }),
        prisma_1.default.bill.create({
            data: {
                userId: bill.userId,
                name: bill.name,
                amount: bill.amount,
                dueDate: nextDueDate,
                frequency: bill.frequency,
                description: bill.description,
                reminderDays: bill.reminderDays,
                isPaid: false,
                reminderSent: false
            }
        })
    ]);
    return { nextDueDate };
};
exports.markBillPaid = markBillPaid;
// Get bills grouped by date — used by calendar view
const getBillsForCalendar = async (userId, year, month) => {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59);
    const bills = await prisma_1.default.bill.findMany({
        where: { userId, dueDate: { gte: start, lte: end } },
        orderBy: { dueDate: 'asc' }
    });
    // Group by day number
    const grouped = {};
    bills.forEach(bill => {
        const day = String(bill.dueDate.getDate());
        if (!grouped[day])
            grouped[day] = [];
        grouped[day].push(bill);
    });
    return grouped;
};
exports.getBillsForCalendar = getBillsForCalendar;
//# sourceMappingURL=billService.js.map