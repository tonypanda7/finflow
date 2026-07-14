import { Response }   from 'express'
import { authReq }    from '../middleware/authMiddleware'
import { BillFrequency } from '@prisma/client'
import prisma         from '../services/prisma'
import {
  createBill,
  getUserBills,
  markBillPaid,
  getBillsForCalendar
} from '../services/billService'

const parseDateOnly = (value: unknown): Date | null => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day, 12)

  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null
}

export const addBill = async (req: authReq, res: Response) => {
  try {
    const { name, amount, dueDate, frequency, description, reminderDays } = req.body
    const parsedDate =parseDateOnly(dueDate)
    if (!name || !amount || !dueDate || !frequency) {
      return res.status(400).json({ message: 'Name, amount, dueDate and frequency are required' })
    }
    if (!Object.values(BillFrequency).includes(frequency)) {
      return res.status(400).json({ message: 'Invalid frequency' })
    }
    if (!Number.isInteger(amount) || amount <= 0) {
      return res.status(400).json({ message: 'Amount must be a positive integer in paise' })
    }

    if (!parsedDate ) {
      return res.status(400).json({ message: 'Date not valid' })
    }


    const bill = await createBill(
      req.userId!, name, amount,
      parsedDate, frequency, description,
      reminderDays ?? 3
    )

    return res.status(201).json({ message: 'Bill created', bill })
  } catch { return res.status(500).json({ message: 'Server error' }) }
}

export const getBills = async (req: authReq, res: Response) => {
  try {
    const bills = await getUserBills(req.userId!)
    return res.status(200).json({ bills })
  } catch { return res.status(500).json({ message: 'Server error' }) }
}

export const getCalendar = async (req: authReq, res: Response) => {
  try {
    const year  = parseInt(req.query.year  as string) || new Date().getFullYear()
    const month = parseInt(req.query.month as string) || new Date().getMonth() + 1
    const data  = await getBillsForCalendar(req.userId!, year, month)
    return res.status(200).json({ data, year, month })
  } catch { return res.status(500).json({ message: 'Server error' }) }
}

export const payBill = async (req: authReq, res: Response) => {
  try {
    const result = await markBillPaid(req.params.id as string, req.userId!)
    return res.status(200).json({ message: 'Bill marked as paid', nextDueDate: result.nextDueDate })
  } catch (err: any) {
    if (err.message === 'Bill not found') return res.status(404).json({ message: err.message })
    return res.status(500).json({ message: 'Server error' })
  }
}

export const updateBill = async (req: authReq, res: Response) => {
  try {
    const existing = await prisma.bill.findFirst({ where: { id: req.params.id as string, userId: req.userId! } })
    if (!existing) return res.status(404).json({ message: 'Bill not found' })

    const { name, amount, dueDate, frequency, description, reminderDays } = req.body
    const updated = await prisma.bill.update({
      where: { id: req.params.id as string },
      data: {
        ...(name         && { name }),
        ...(amount       && { amount }),
        ...(dueDate      && { dueDate: new Date(dueDate) }),
        ...(frequency    && { frequency }),
        ...(description  !== undefined && { description }),
        ...(reminderDays !== undefined && { reminderDays })
      }
    })

    return res.status(200).json({ message: 'Bill updated', bill: updated })
  } catch { return res.status(500).json({ message: 'Server error' }) }
}

export const deleteBill = async (req: authReq, res: Response) => {
  try {
    const existing = await prisma.bill.findFirst({ where: { id: req.params.id as string, userId: req.userId! } })
    if (!existing) return res.status(404).json({ message: 'Bill not found' })

    await prisma.bill.delete({ where: { id: req.params.id as string } })
    return res.status(200).json({ message: 'Bill deleted' })
  } catch { return res.status(500).json({ message: 'Server error' }) }
}
