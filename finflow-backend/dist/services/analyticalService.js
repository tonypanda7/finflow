"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMonthlySummary = exports.getCategoryAnalytics = exports.getMonthlyAnalytics = exports.getMonthlyWeeklyAnalytics = exports.getWeeklyDailyAnalytics = void 0;
const prisma_1 = __importDefault(require("./prisma"));
const toIST = (date) => new Date(date.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
// Main functions
/*
export const getMonthlyDailyAnalytics = async(userId : string , year :number, month :number)=>{
    const startMonth = new Date(year,month-1,1)
    const endMonth = new Date(year,month,0,23,59,59)
    const daysInMonth = new Date(year,month,0).getDate()

    const transactions = await prisma.transaction.findMany({
        where:{userId,dateTime:{gte:startMonth,lte:endMonth},type:{in:['EXPENSE','INCOME']}},
        select:{dateTime:true,type:true,amount:true}})
        
    const days : Record<number,{day:number,label:string,income:number,expense:number,date:string}> = {}
    for (let i=1;i<=daysInMonth;i++){
        const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(i).padStart(2,'0')}`
        days[i] = {day:i,label:`${i}`,expense:0,income:0,date:dateStr}
    }

    transactions.forEach(tx =>{
        const date = new Date(tx.dateTime).getDate()
        if(!days[date]) return
        if (tx.type==='EXPENSE'){
            days[date].expense+=tx.amount
        }
        if(tx.type==='INCOME') days[date].income+=tx.amount
    })

    return Object.values(days)
}
*/
const getWeeklyDailyAnalytics = async (userId, localDateStr) => {
    let today;
    if (localDateStr) {
        const parts = localDateStr.split('-');
        if (parts.length === 3) {
            today = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
        }
        else {
            today = new Date();
        }
    }
    else {
        today = new Date();
    }
    today.setHours(0, 0, 0, 0);
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 6);
    const transactions = await prisma_1.default.transaction.findMany({
        where: { userId, dateTime: { gte: sevenDaysAgo }, type: { in: ['INCOME', 'EXPENSE'] } },
        select: { dateTime: true, type: true, amount: true }
    });
    const daysList = [];
    const daysMap = {};
    for (let i = 0; i < 7; i++) {
        const newDate = new Date(sevenDaysAgo);
        newDate.setDate(sevenDaysAgo.getDate() + i);
        const dateStr = `${newDate.getFullYear()}-${String(newDate.getMonth() + 1).padStart(2, '0')}-${String(newDate.getDate()).padStart(2, '0')}`;
        const dayObj = { day: newDate.getDate(), label: `${newDate.getDate()}`, expense: 0, income: 0, date: dateStr };
        daysList.push(dayObj);
        daysMap[dateStr] = dayObj;
    }
    transactions.forEach(tx => {
        const txDate = new Date(tx.dateTime);
        const dateStr = `${txDate.getFullYear()}-${String(txDate.getMonth() + 1).padStart(2, '0')}-${String(txDate.getDate()).padStart(2, '0')}`;
        if (daysMap[dateStr]) {
            if (tx.type === 'EXPENSE') {
                daysMap[dateStr].expense += tx.amount;
            }
            if (tx.type === 'INCOME') {
                daysMap[dateStr].income += tx.amount;
            }
        }
    });
    return daysList;
};
exports.getWeeklyDailyAnalytics = getWeeklyDailyAnalytics;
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
    while (cursor <= endMonth) {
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
    const fiveMonthsAgo = new Date();
    fiveMonthsAgo.setMonth(fiveMonthsAgo.getMonth() - 4);
    fiveMonthsAgo.setDate(1);
    fiveMonthsAgo.setHours(0, 0, 0, 0);
    const transactions = await prisma_1.default.transaction.findMany({
        where: { userId, dateTime: { gte: fiveMonthsAgo } },
        select: { type: true, amount: true, dateTime: true }
    });
    const months = {};
    const MONTH_SHORT = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ];
    for (let i = 0; i < 5; i++) {
        const date = new Date();
        date.setDate(1);
        date.setMonth(date.getMonth() - i);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        months[key] = { income: 0, expense: 0, net: 0, label: MONTH_SHORT[date.getMonth()], month: key };
    }
    transactions.forEach(tx => {
        const txTime = new Date(tx.dateTime);
        const key = `${txTime.getFullYear()}-${String(txTime.getMonth() + 1).padStart(2, '0')}`;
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
    return Object.values(months).sort((a, b) => a.month.localeCompare(b.month));
};
exports.getMonthlyAnalytics = getMonthlyAnalytics;
const getCategoryAnalytics = async (userId, period = 'monthly', dateStr) => {
    const targetDate = dateStr ? new Date(dateStr) : new Date();
    let start;
    let end;
    if (period === 'daily') {
        start = new Date(targetDate);
        start.setHours(0, 0, 0, 0);
        end = new Date(targetDate);
        end.setHours(23, 59, 59, 999);
    }
    else if (period === 'weekly') {
        const day = targetDate.getDay();
        const diff = targetDate.getDate() - day + (day === 0 ? -6 : 1);
        start = new Date(targetDate);
        start.setDate(diff);
        start.setHours(0, 0, 0, 0);
        end = new Date(start);
        end.setDate(start.getDate() + 6);
        end.setHours(23, 59, 59, 999);
    }
    else {
        start = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
        end = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0, 23, 59, 59, 999);
    }
    const transactions = await prisma_1.default.transaction.findMany({
        where: {
            userId,
            dateTime: { gte: start, lte: end },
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
    const avgDailySpend = daysElapsed > 0 ? Math.round(thisMonth.expense / daysElapsed) : 0;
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