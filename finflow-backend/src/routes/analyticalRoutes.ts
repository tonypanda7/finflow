import { Router } from "express";
import { protect } from "../middleware/authMiddleware";
import { MonthlyAnalytics,MonthlyDailyAnalytics,MonthlySummary,MonthlyWeeklyAnalytics,categoryAnalytics } from "../controllers/analyticalController";

const analyticalRouter = Router()
analyticalRouter.get('/daily',protect,MonthlyDailyAnalytics)
analyticalRouter.get('/weekly',protect,MonthlyWeeklyAnalytics)
analyticalRouter.get('/summary',protect,MonthlySummary)
analyticalRouter.get('/categories',protect,categoryAnalytics)
analyticalRouter.get('/monthly',protect,MonthlyAnalytics)

export default analyticalRouter