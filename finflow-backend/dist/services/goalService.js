"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getGoalImpactWarning = exports.contributeToGoal = exports.getUserGoals = exports.createGoal = exports.getGoalAnalytics = void 0;
const prisma_1 = __importDefault(require("./prisma"));
const getGoalAnalytics = (goal) => {
    const remaining = goal.targetAmount - goal.savedAmount;
    const progress = Math.min(Math.round((goal.savedAmount / goal.targetAmount) * 100), 100);
    if (!goal.deadline || remaining <= 0) {
        return { progress, remaining, daysLeft: null, weeksRequirement: null, monthsRequirement: null, isOnTrack: remaining <= 0, isOverdue: false, status: remaining <= 0 ? 'COMPLETED' : "NO_DEADLINE" };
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
        progress,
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
//crud operations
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
            data: { savedAmount: newSaved, isCompleted: isComplete, completedAt: isComplete ? new Date() : null }
        }),
        prisma_1.default.goalContribution.create({ data: { userId, goalId, amount, note } })
    ]);
    return { newSaved, isComplete };
};
exports.contributeToGoal = contributeToGoal;
const getGoalImpactWarning = async (userId, expenseAmount) => {
    const goals = await prisma_1.default.goal.findMany({
        where: { userId, isCompleted: false }
    });
    const warnings = [];
    for (const goal of goals) {
        const remaining = goal.targetAmount - goal.savedAmount;
        if (remaining <= 0)
            continue;
        if (!goal.deadline)
            continue;
        const now = new Date();
        const msLeft = goal.deadline.getTime() - now.getTime();
        const daysLeft = Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24)));
        if (daysLeft === 0)
            continue;
        const dailyRequired = remaining / daysLeft;
        const weeklyRequired = dailyRequired * 7;
        // Warn if this single expense exceeds a week's worth of required savings
        if (expenseAmount >= weeklyRequired) {
            warnings.push({
                goalId: goal.id,
                name: goal.name,
                emoji: goal.emoji,
                message: `This expense (₹${(expenseAmount / 100).toFixed(0)}) exceeds your weekly savings target of ₹${(weeklyRequired / 100).toFixed(0)} for "${goal.name}"`
            });
        }
    }
    return warnings;
};
exports.getGoalImpactWarning = getGoalImpactWarning;
//# sourceMappingURL=goalService.js.map