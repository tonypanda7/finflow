"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middleware/authMiddleware");
const analyticalController_1 = require("../controllers/analyticalController");
const analyticalRouter = (0, express_1.Router)();
analyticalRouter.get('/daily', authMiddleware_1.protect, analyticalController_1.MonthlyDailyAnalytics);
analyticalRouter.get('/weekly', authMiddleware_1.protect, analyticalController_1.MonthlyWeeklyAnalytics);
analyticalRouter.get('/summary', authMiddleware_1.protect, analyticalController_1.MonthlySummary);
analyticalRouter.get('/categories', authMiddleware_1.protect, analyticalController_1.categoryAnalytics);
analyticalRouter.get('/monthly', authMiddleware_1.protect, analyticalController_1.MonthlyAnalytics);
exports.default = analyticalRouter;
//# sourceMappingURL=analyticalRoutes.js.map