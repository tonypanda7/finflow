import { Response }  from 'express'
import { authReq }   from '../middleware/authMiddleware'
import prisma        from '../services/prisma'
import {
  createGoal,
  getUserGoals,
  contributeToGoal,
  getGoalAnalytics
} from '../services/goalService'

export const addGoal = async (req: authReq, res: Response) => {
  try {
    const { name, targetAmount, emoji, description, deadline } = req.body
    if (!name || !targetAmount) {
      return res.status(400).json({ message: 'Name and target amount are required' })
    }
    if (!Number.isInteger(targetAmount) || targetAmount <= 0) {
      return res.status(400).json({ message: 'Target amount must be a positive integer in paise' })
    }

    const goal = await createGoal(
      req.userId!, name, targetAmount,
      emoji || '🎯', description,
      deadline ? new Date(deadline) : undefined
    )

    return res.status(201).json({ message: 'Goal created', goal })
  } catch { return res.status(500).json({ message: 'Server error' }) }
}

export const getGoals = async (req: authReq, res: Response) => {
  try {
    const goals = await getUserGoals(req.userId!)
    return res.status(200).json({ goals })
  } catch { return res.status(500).json({ message: 'Server error' }) }
}

export const getGoalDetail = async (req: authReq, res: Response) => {
  try {
    const goal = await prisma.goal.findFirst({
      where:   { id: req.params.id as string, userId: req.userId! },
      include: { contributions: { orderBy: { createdAt: 'desc' } } }
    })
    if (!goal) return res.status(404).json({ message: 'Goal not found' })

    return res.status(200).json({
      goal:     { ...goal, insights: getGoalAnalytics(goal) }
    })
  } catch { return res.status(500).json({ message: 'Server error' }) }
}

export const updateGoal = async (req: authReq, res: Response) => {
  try {
    const { name, targetAmount, emoji, description, deadline } = req.body
    const existing = await prisma.goal.findFirst({ where: { id: req.params.id as string, userId: req.userId! } })
    if (!existing) return res.status(404).json({ message: 'Goal not found' })

    const updated = await prisma.goal.update({
      where: { id: req.params.id as string },
      data: {
        ...(name         && { name }),
        ...(targetAmount && { targetAmount }),
        ...(emoji        && { emoji }),
        ...(description  !== undefined && { description }),
        ...(deadline     !== undefined && { deadline: deadline ? new Date(deadline) : null })
      }
    })

    return res.status(200).json({ message: 'Goal updated', goal: updated })
  } catch { return res.status(500).json({ message: 'Server error' }) }
}

export const deleteGoal = async (req: authReq, res: Response) => {
  try {
    const existing = await prisma.goal.findFirst({ where: { id: req.params.id as string, userId: req.userId! } })
    if (!existing) return res.status(404).json({ message: 'Goal not found' })

    await prisma.goalContribution.deleteMany({ where: { goalId: req.params.id as string } })
    await prisma.goal.delete({ where: { id: req.params.id as string } })

    return res.status(200).json({ message: 'Goal deleted' })
  } catch { return res.status(500).json({ message: 'Server error' }) }
}

export const contribute = async (req: authReq, res: Response) => {
  try {
    const { amount, note } = req.body
    if (!amount || !Number.isInteger(amount) || amount <= 0) {
      return res.status(400).json({ message: 'Amount must be a positive integer in paise' })
    }

    const result = await contributeToGoal(req.userId!, req.params.id as string, amount, note)

    return res.status(200).json({
      message:    result.isComplete ? '🎉 Goal completed!' : 'Contribution added',
      ...result
    })
  } catch (err: any) {
    if (err.message === 'goal not found')       return res.status(404).json({ message: 'Goal not found' })
    if (err.message === 'goal completed') return res.status(400).json({ message: 'Goal already completed' })
    return res.status(500).json({ message: 'Server error' })
  }
}
