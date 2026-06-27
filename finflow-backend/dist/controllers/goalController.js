"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.contribute = exports.deleteGoal = exports.updateGoal = exports.getGoalDetail = exports.getGoals = exports.addGoal = void 0;
const prisma_1 = __importDefault(require("../services/prisma"));
const goalService_1 = require("../services/goalService");
const addGoal = async (req, res) => {
    try {
        const { name, targetAmount, emoji, description, deadline } = req.body;
        if (!name || !targetAmount) {
            return res.status(400).json({ message: 'Name and target amount are required' });
        }
        if (!Number.isInteger(targetAmount) || targetAmount <= 0) {
            return res.status(400).json({ message: 'Target amount must be a positive integer in paise' });
        }
        const goal = await (0, goalService_1.createGoal)(req.userId, name, targetAmount, emoji || '🎯', description, deadline ? new Date(deadline) : undefined);
        return res.status(201).json({ message: 'Goal created', goal });
    }
    catch {
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.addGoal = addGoal;
const getGoals = async (req, res) => {
    try {
        const goals = await (0, goalService_1.getUserGoals)(req.userId);
        return res.status(200).json({ goals });
    }
    catch {
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.getGoals = getGoals;
const getGoalDetail = async (req, res) => {
    try {
        const goal = await prisma_1.default.goal.findFirst({
            where: { id: req.params.id, userId: req.userId },
            include: { contributions: { orderBy: { createdAt: 'desc' } } }
        });
        if (!goal)
            return res.status(404).json({ message: 'Goal not found' });
        return res.status(200).json({
            goal: { ...goal, insights: (0, goalService_1.getGoalAnalytics)(goal) }
        });
    }
    catch {
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.getGoalDetail = getGoalDetail;
const updateGoal = async (req, res) => {
    try {
        const { name, targetAmount, emoji, description, deadline } = req.body;
        const existing = await prisma_1.default.goal.findFirst({ where: { id: req.params.id, userId: req.userId } });
        if (!existing)
            return res.status(404).json({ message: 'Goal not found' });
        const updated = await prisma_1.default.goal.update({
            where: { id: req.params.id },
            data: {
                ...(name && { name }),
                ...(targetAmount && { targetAmount }),
                ...(emoji && { emoji }),
                ...(description !== undefined && { description }),
                ...(deadline !== undefined && { deadline: deadline ? new Date(deadline) : null })
            }
        });
        return res.status(200).json({ message: 'Goal updated', goal: updated });
    }
    catch {
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.updateGoal = updateGoal;
const deleteGoal = async (req, res) => {
    try {
        const existing = await prisma_1.default.goal.findFirst({ where: { id: req.params.id, userId: req.userId } });
        if (!existing)
            return res.status(404).json({ message: 'Goal not found' });
        await prisma_1.default.goalContribution.deleteMany({ where: { goalId: req.params.id } });
        await prisma_1.default.goal.delete({ where: { id: req.params.id } });
        return res.status(200).json({ message: 'Goal deleted' });
    }
    catch {
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteGoal = deleteGoal;
const contribute = async (req, res) => {
    try {
        const { amount, note } = req.body;
        if (!amount || !Number.isInteger(amount) || amount <= 0) {
            return res.status(400).json({ message: 'Amount must be a positive integer in paise' });
        }
        const result = await (0, goalService_1.contributeToGoal)(req.userId, req.params.id, amount, note);
        return res.status(200).json({
            message: result.isComplete ? '🎉 Goal completed!' : 'Contribution added',
            ...result
        });
    }
    catch (err) {
        if (err.message === 'goal not found')
            return res.status(404).json({ message: 'Goal not found' });
        if (err.message === 'goal completed')
            return res.status(400).json({ message: 'Goal already completed' });
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.contribute = contribute;
//# sourceMappingURL=goalController.js.map