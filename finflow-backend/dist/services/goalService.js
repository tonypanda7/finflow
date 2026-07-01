"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getGoalImpactWarning = exports.contributeToGoal = exports.getUserGoals = exports.createGoal = exports.getGoalAnalytics = void 0;
const prisma_1 = __importDefault(require("./prisma"));
const getGoalAnalytics = (goal) => {
    const remaining = goal.targetAmount - goal.savedAmount;
    const progress = goal.targetAmount > 0
        ? Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100))
        : 0;
    if (!goal.deadline || remaining <= 0) {
        return {
            progressPct: progress,
            remaining,
            daysLeft: null,
            weeklyRequired: null,
            monthlyRequired: null,
            isOnTrack: remaining <= 0,
            isOverdue: false,
            status: remaining <= 0 ? 'COMPLETED' : 'NO_DEADLINE'
        };
    }
    const now = new Date();
    const msLeft = goal.deadline.getTime() - now.getTime();
    const daysLeft = Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24)));
    const weeksLeft = daysLeft / 7;
    const monthsLeft = daysLeft / 30.44;
    const weeklyRequired = weeksLeft > 0 ? Math.ceil(remaining / weeksLeft) : null;
    const monthlyRequired = monthsLeft > 0 ? Math.ceil(remaining / monthsLeft) : null;
    // On-track check: expected savings at this point in time
    const totalDays = Math.ceil((goal.deadline.getTime() - goal.createdAt.getTime()) / (1000 * 60 * 60 * 24));
    const daysElapsed = totalDays - daysLeft;
    const expectedSaved = totalDays > 0 ? Math.floor((daysElapsed / totalDays) * goal.targetAmount) : 0;
    const isOnTrack = goal.savedAmount >= expectedSaved;
    const isOverdue = daysLeft === 0 && remaining > 0;
    return {
        progressPct: progress,
        remaining,
        daysLeft,
        weeklyRequired,
        monthlyRequired,
        isOnTrack,
        isOverdue,
        expectedSaved,
        status: isOverdue ? 'OVERDUE' : isOnTrack ? 'ON_TRACK' : 'BEHIND'
    };
};
exports.getGoalAnalytics = getGoalAnalytics;
// CRUD operations
const createGoal = async (userId, name, targetAmount, emoji, description, deadline) => {
    return prisma_1.default.goal.create({
        data: { userId, name, targetAmount, savedAmount: 0, emoji, description, deadline }
    });
};
exports.createGoal = createGoal;
const getUserGoals = async (userId) => {
    const goals = await prisma_1.default.goal.findMany({
        where: { userId, isCompleted: false },
        orderBy: { createdAt: 'desc' },
        include: { contributions: { orderBy: { createdAt: 'desc' }, take: 3 } }
    });
    return goals.map(g => ({
        ...g,
        insights: (0, exports.getGoalAnalytics)(g)
    }));
};
exports.getUserGoals = getUserGoals;
const contributeToGoal = async (userId, goalId, amount, note) => {
    const goal = await prisma_1.default.goal.findFirst({ where: { id: goalId, userId } });
    if (!goal)
        throw new Error('goal not found');
    if (goal.isCompleted)
        throw new Error('goal completed');
    const newSaved = goal.savedAmount + amount;
    const isComplete = newSaved >= goal.targetAmount;
    await prisma_1.default.$transaction([
        prisma_1.default.goal.update({
            where: { id: goalId },
            data: {
                savedAmount: newSaved,
                isCompleted: isComplete,
                completedAt: isComplete ? new Date() : null
            }
        }),
        prisma_1.default.goalContribution.create({
            data: { userId, goalId, amount, note }
        })
    ]);
    return { newSaved, isComplete };
};
exports.contributeToGoal = contributeToGoal;
const getGoalImpactWarning = async (userId, expenseAmount) => {
    const warnings = [];
    const goals = await prisma_1.default.goal.findMany({
        where: { userId, isCompleted: false, deadline: { not: null } }
    });
    for (const goal of goals) {
        const insights = (0, exports.getGoalAnalytics)(goal);
        if (!insights.monthlyRequired)
            continue;
        // Only warn if user is BEHIND and the expense is significant
        // "Significant" = more than 20% of their monthly required savings
        const significantThreshold = insights.monthlyRequired * 0.2;
        if (!insights.isOnTrack && expenseAmount > significantThreshold) {
            warnings.push({
                goalName: goal.name,
                monthlyRequired: insights.monthlyRequired,
                message: `You're behind on your "${goal.name}" ${goal.emoji} goal. You need to save ₹${(insights.monthlyRequired / 100).toLocaleString('en-IN')}/month to reach it by the deadline.`
            });
        }
    }
    return warnings;
};
exports.getGoalImpactWarning = getGoalImpactWarning;
//# sourceMappingURL=goalService.js.map