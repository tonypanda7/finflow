"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MonthlySummary = exports.MonthlyAnalytics = exports.categoryAnalytics = exports.MonthlyWeeklyAnalytics = exports.MonthlyDailyAnalytics = void 0;
const analyticalService_1 = require("../services/analyticalService");
const MonthlyDailyAnalytics = async (req, res) => {
    try {
        const year = parseInt(req.query.year) || new Date().getFullYear();
        const month = parseInt(req.query.month) || new Date().getMonth() + 1;
        if (month < 1 || month > 12) {
            return res.status(400).json({ message: 'Month must be between 1 and 12' });
        }
        const data = await (0, analyticalService_1.getMonthlyDailyAnalytics)(req.userId, year, month);
        return res.status(200).json({ data, year, month });
    }
    catch (error) {
        return res.status(500).json({ message: `Server error ${error}` });
    }
};
exports.MonthlyDailyAnalytics = MonthlyDailyAnalytics;
const MonthlyWeeklyAnalytics = async (req, res) => {
    try {
        const year = parseInt(req.query.year) || new Date().getFullYear();
        const month = parseInt(req.query.month) || new Date().getMonth() + 1;
        if (month < 1 || month > 12) {
            return res.status(400).json({ message: 'Month must be between 1 and 12' });
        }
        const data = await (0, analyticalService_1.getMonthlyWeeklyAnalytics)(req.userId, year, month);
        return res.status(200).json({ data, year, month });
    }
    catch (error) {
        return res.status(500).json({ message: `Server error ${error}` });
    }
};
exports.MonthlyWeeklyAnalytics = MonthlyWeeklyAnalytics;
const categoryAnalytics = async (req, res) => {
    try {
        const month = req.query.month;
        const data = await (0, analyticalService_1.getCategoryAnalytics)(req.userId, month);
        return res.status(200).json({ data });
    }
    catch (error) {
        return res.status(500).json({ message: `Server error ${error}` });
    }
};
exports.categoryAnalytics = categoryAnalytics;
const MonthlyAnalytics = async (req, res) => {
    try {
        const data = await (0, analyticalService_1.getMonthlyAnalytics)(req.userId);
        return res.status(200).json({ data });
    }
    catch (error) {
        return res.status(500).json({ message: `Server error ${error}` });
    }
};
exports.MonthlyAnalytics = MonthlyAnalytics;
const MonthlySummary = async (req, res) => {
    try {
        const data = await (0, analyticalService_1.getMonthlySummary)(req.userId);
        return res.status(200).json({ data });
    }
    catch (error) {
        return res.status(500).json({ message: `Server error ${error}` });
    }
};
exports.MonthlySummary = MonthlySummary;
//# sourceMappingURL=analyticalController.js.map