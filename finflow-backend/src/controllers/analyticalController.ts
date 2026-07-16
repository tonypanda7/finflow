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
        return res.status(500).json({ message: `Server error ${error}` })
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
        return res.status(500).json({ message: `Server error ${error}` })
    }
}

export const categoryAnalytics = async (req:authReq,res:Response)=>{
    try{
        const month = req.query.month as  string | undefined
        const data = await getCategoryAnalytics(req.userId!,month)
        return res.status(200).json({data})
    }catch (error) {
        return res.status(500).json({ message: `Server error ${error}` })
    }
}

export const MonthlyAnalytics = async (req:authReq,res:Response)=>{
    try{
        const data = await getMonthlyAnalytics(req.userId!)
        return res.status(200).json({data})
    }catch (error) {
        return res.status(500).json({ message: `Server error ${error}` })
    }
}

export const MonthlySummary = async (req:authReq,res:Response)=>{
    try{
        const data = await getMonthlySummary(req.userId!)
        return res.status(200).json({data})
    }catch (error) {
        return res.status(500).json({ message: `Server error ${error}` })
    }
}