import { authReq } from "../middleware/authMiddleware";
import { Response } from "express";
import { getWeeklyDailyAnalytics,getMonthlyWeeklyAnalytics,getCategoryAnalytics,getMonthlyAnalytics,getMonthlySummary } from "../services/analyticalService";

export const MonthlyDailyAnalytics = async (req:authReq,res:Response)=>{
    try{
        const year = parseInt(req.query.year as string) || new Date().getFullYear()
        const month = parseInt(req.query.month as  string) || new Date().getMonth()+1
        const localDate = req.query.localDate as string | undefined

        if (month < 1 || month > 12) {
        return res.status(400).json({ message: 'Month must be between 1 and 12' })
        }

        const data = await getWeeklyDailyAnalytics(req.userId!, localDate)
        return res.status(200).json({data,year,month})
    }catch (error) {
        console.error('[AnalyticalController] MonthlyDailyAnalytics error:', error)
        return res.status(500).json({ message: 'Server error' })
    }
}

export const MonthlyWeeklyAnalytics = async (req:authReq,res:Response)=>{
    try{
        const year = parseInt(req.query.year as string) || new Date().getFullYear()
        const month = parseInt(req.query.month as  string) || new Date().getMonth()+1

        if (month < 1 || month > 12) {
        return res.status(400).json({ message: 'Month must be between 1 and 12' })
        }

        const data = await getMonthlyWeeklyAnalytics(req.userId!,year,month)
        return res.status(200).json({data,year,month})
    }catch (error) {
        console.error('[AnalyticalController] MonthlyWeeklyAnalytics error:', error)
        return res.status(500).json({ message: 'Server error' })
    }
}

export const categoryAnalytics = async (req:authReq,res:Response)=>{
    try{
        let period = (req.query.period as 'daily' | 'weekly' | 'monthly') || 'monthly'
        let date = req.query.date as string | undefined

        // Backwards compatibility for dashboard or legacy calls passing month parameter
        if (req.query.month) {
            period = 'monthly'
            date = req.query.month as string + '-01'
        }

        const data = await getCategoryAnalytics(req.userId!, period, date)
        return res.status(200).json({data})
    }catch (error) {
        console.error('[AnalyticalController] categoryAnalytics error:', error)
        return res.status(500).json({ message: 'Server error' })
    }
}

export const MonthlyAnalytics = async (req:authReq,res:Response)=>{
    try{
        const data = await getMonthlyAnalytics(req.userId!)
        return res.status(200).json({data})
    }catch (error) {
        console.error('[AnalyticalController] MonthlyAnalytics error:', error)
        return res.status(500).json({ message: 'Server error' })
    }
}

export const MonthlySummary = async (req:authReq,res:Response)=>{
    try{
        const data = await getMonthlySummary(req.userId!)
        return res.status(200).json({data})
    }catch (error) {
        console.error('[AnalyticalController] MonthlySummary error:', error)
        return res.status(500).json({ message: 'Server error' })
    }
}