"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMonthlySummary = exports.getCategoryAnalytics = exports.getMonthlyAnalytics = exports.getMonthlyWeeklyAnalytics = exports.getMonthlyDailyAnalytics = void 0;
const prisma_1 = __importDefault(require("./prisma"));
const toIST = (date) => new Date(date.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
// Main functions
const getMonthlyDailyAnalytics = async (userId, year, month) => {
    const startMonth = new Date(year, month - 1, 1);
    const endMonth = new Date(year, month, 0, 23, 59, 59);
    const daysInMonth = new Date(year, month, 0).getDate();
    const transactions = await prisma_1.default.transaction.findMany({
        where: { userId, dateTime: { gte: startMonth, lte: endMonth }, type: { in: ['EXPENSE', 'INCOME'] } },
        select: { dateTime: true, type: true, amount: true }
    });
    const days = {};
    for (let i = 1; i <= daysInMonth; i++) {
        days[i] = { day: i, label: `${i}`, expense: 0, income: 0 };
    }
    transactions.forEach(tx => {
        const date = new Date(tx.dateTime).getDate();
        if (!days[date])
            return;
        if (tx.type === 'EXPENSE') {
            days[date].expense += tx.amount;
        }
        if (tx.type === 'INCOME')
            days[date].income += tx.amount;
    });
    return Object.values(days);
};
exports.getMonthlyDailyAnalytics = getMonthlyDailyAnalytics;
const getMonthlyWeeklyAnalytics = async (userId, year, month) => {
    const startMonth = new Date(year, month - 1, 1);
    const endMonth = new Date(year, month, 0, 23, 59, 59);
    const transactions = await prisma_1.default.transaction.findMany({
        where: {
            userId,
            dateTime: { gte: startMonth, lte: endMonth },
            type: { in: ['INCOME', 'EXPENSE'] }
        },
        select: { amount: true, type: true, dateTime: true }
    });
    // Build Sun–Sat week boundaries covering this month
    const weeks = [];
    const cursor = new Date(startMonth);
    cursor.setDate(cursor.getDate() - cursor.getDay());
    cursor.setHours(0, 0, 0, 0);
    let weekNum = 1;
    while (cursor <= startMonth) {
        const weekStart = new Date(cursor);
        const weekEnd = new Date(cursor);
        weekEnd.setDate(weekEnd.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);
        if (weekEnd >= startMonth) {
            const displayStart = weekStart < startMonth ? startMonth : weekStart;
            const displayEnd = weekEnd < endMonth ? weekEnd : endMonth;
            const fmt = (d) => `${d.getDate()} ${d.toLocaleString('en-IN', { month: 'short' })}`;
            weeks.push({
                label: `Wk ${weekNum} (${fmt(displayStart)}–${fmt(displayEnd)})`,
                start: weekStart,
                end: weekEnd,
                income: 0,
                expense: 0
            });
            weekNum++;
        }
        cursor.setDate(cursor.getDate() + 7);
    }
    transactions.forEach(tx => {
        const txTime = new Date(tx.dateTime).getTime();
        const week = weeks.find(w => txTime >= w.start.getTime() && txTime <= w.end.getTime());
        if (!week)
            return;
        if (tx.type === 'EXPENSE')
            week.expense += tx.amount;
        if (tx.type === 'INCOME')
            week.income += tx.amount;
    });
    return weeks.map(w => ({ label: w.label, expense: w.expense, income: w.income }));
};
exports.getMonthlyWeeklyAnalytics = getMonthlyWeeklyAnalytics;
const getMonthlyAnalytics = async (userId) => {
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
    twelveMonthsAgo.setDate(1);
    twelveMonthsAgo.setHours(0, 0, 0, 0);
    const transactions = await prisma_1.default.transaction.findMany({
        where: { userId, dateTime: { gte: twelveMonthsAgo } },
        select: { type: true, amount: true, dateTime: true }
    });
    const months = {};
    const MONTH_SHORT = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ];
    for (let i = 0; i < 11; i++) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const key = `${date.getFullYear}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        months[key] = { income: 0, expense: 0, net: 0, label: MONTH_SHORT[date.getMonth()], month: key };
    }
    transactions.forEach(tx => {
        const txTime = toIST(new Date(tx.dateTime));
        const key = `${txTime.getFullYear}-${String(txTime.getMonth() + 1).padStart(2, '0')}`;
        if (!months[key])
            return;
        if (tx.type === 'EXPENSE')
            months[key].expense += tx.amount;
        if (tx.type === 'INCOME')
            months[key].income += tx.amount;
    });
    Object.values(months).forEach(m => {
        m.net = m.income - m.expense;
    });
    return Object.values(months);
};
exports.getMonthlyAnalytics = getMonthlyAnalytics;
const getCategoryAnalytics = async (userId, month) => {
    const date = new Date();
    const target = month ? new Date(month + '-01') : new Date(date.getFullYear(), date.getMonth(), 1);
    const monthStart = new Date(target.getFullYear(), target.getMonth(), 1);
    const monthEnd = new Date(target.getFullYear(), target.getMonth() + 1, 0, 23, 59, 59);
    const transactions = await prisma_1.default.transaction.findMany({
        where: {
            userId,
            dateTime: { gte: monthStart, lte: monthEnd },
            type: 'EXPENSE'
        },
        select: { amount: true, type: true, category: true }
    });
    const categoryAnalytics = {};
    let grandTotal = 0;
    transactions.forEach(tx => {
        categoryAnalytics[tx.category] = (categoryAnalytics[tx.category] || 0) + tx.amount;
        grandTotal += tx.amount;
    });
    return Object.entries(categoryAnalytics).map(([category, amount]) => ({
        category, amount, percentage: amount > 0 ? Math.round(amount / grandTotal * 100) : 0
    })).sort((a, b) => b.amount - a.amount);
};
exports.getCategoryAnalytics = getCategoryAnalytics;
const getMonthlySummary = async (userId) => {
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    const [thismonthTx, lastMonthTx, totalCount] = await Promise.all([
        prisma_1.default.transaction.findMany({
            where: {
                userId,
                dateTime: { gte: thisMonthStart },
                type: { in: ['EXPENSE', 'INCOME'] }
            },
            select: { amount: true, type: true }
        }),
        prisma_1.default.transaction.findMany({
            where: {
                userId,
                dateTime: { gte: lastMonthStart, lte: lastMonthEnd },
                type: { in: ['EXPENSE', 'INCOME'] }
            },
            select: { amount: true, type: true }
        }),
        prisma_1.default.transaction.count({ where: { userId, dateTime: { gte: lastMonthStart } } })
    ]);
    const aggreagator = (txt) => {
        const income = txt.filter(t => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0);
        const expense = txt.filter(t => t.type === 'EXPENSE').reduce((s, t) => s + t.amount, 0);
        let net = (income - expense);
        return { income, expense, net };
    };
    const thisMonth = aggreagator(thismonthTx);
    const lastMonth = aggreagator(lastMonthTx);
    const expenseChange = lastMonth.expense > 0 ? Math.round((thisMonth.expense - lastMonth.expense) / lastMonth.expense * 100) : 0;
    const daysElapsed = new Date().getDate();
    const avgDailySpend = daysElapsed > 0 ? Math.round(thisMonth.expense / daysElapsed * 100) : 0;
    return {
        thisMonth,
        lastMonth,
        expenseChange,
        avgDailySpend,
        totalTransactions: totalCount
    };
};
exports.getMonthlySummary = getMonthlySummary;
//# sourceMappingURL=analyticalService.js.map