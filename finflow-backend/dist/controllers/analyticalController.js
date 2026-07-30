"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MonthlySummary = exports.MonthlyAnalytics = exports.categoryAnalytics = exports.MonthlyWeeklyAnalytics = exports.MonthlyDailyAnalytics = void 0;
const analyticalService_1 = require("../services/analyticalService");
const MonthlyDailyAnalytics = async (req, res) => {
    try {
        const year = parseInt(req.query.year) || new Date().getFullYear();
        const month = parseInt(req.query.month) || new Date().getMonth() + 1;
        const localDate = req.query.localDate;
        if (month < 1 || month > 12) {
            return res.status(400).json({ message: 'Month must be between 1 and 12' });
        }
        const data = await (0, analyticalService_1.getWeeklyDailyAnalytics)(req.userId, localDate);
        return res.status(200).json({ data, year, month });
    }
    catch (error) {
        console.error('[AnalyticalController] MonthlyDailyAnalytics error:', error);
        return res.status(500).json({ message: 'Server error' });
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
        console.error('[AnalyticalController] MonthlyWeeklyAnalytics error:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.MonthlyWeeklyAnalytics = MonthlyWeeklyAnalytics;
const categoryAnalytics = async (req, res) => {
    try {
        let period = req.query.period || 'monthly';
        let date = req.query.date;
        // Backwards compatibility for dashboard or legacy calls passing month parameter
        if (req.query.month) {
            period = 'monthly';
            date = req.query.month + '-01';
        }
        const data = await (0, analyticalService_1.getCategoryAnalytics)(req.userId, period, date);
        return res.status(200).json({ data });
    }
    catch (error) {
        console.error('[AnalyticalController] categoryAnalytics error:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.categoryAnalytics = categoryAnalytics;
const MonthlyAnalytics = async (req, res) => {
    try {
        const data = await (0, analyticalService_1.getMonthlyAnalytics)(req.userId);
        return res.status(200).json({ data });
    }
    catch (error) {
        console.error('[AnalyticalController] MonthlyAnalytics error:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.MonthlyAnalytics = MonthlyAnalytics;
const MonthlySummary = async (req, res) => {
    try {
        const data = await (0, analyticalService_1.getMonthlySummary)(req.userId);
        return res.status(200).json({ data });
    }
    catch (error) {
        console.error('[AnalyticalController] MonthlySummary error:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.MonthlySummary = MonthlySummary;
//# sourceMappingURL=analyticalController.js.map