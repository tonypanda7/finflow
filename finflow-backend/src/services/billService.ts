import prisma from './prisma'
import { BillFrequency } from '@prisma/client'

// Calculate the next due date based on frequency
export const calculateNextDueDate = (currentDue: Date, frequency: BillFrequency): Date => {
  const next = new Date(currentDue)
  switch (frequency) {
    case 'DAILY':   next.setDate(next.getDate() + 1);     break
    case 'WEEKLY':  next.setDate(next.getDate() + 7);     break
    case 'MONTHLY': next.setMonth(next.getMonth() + 1);   break
    case 'YEARLY':  next.setFullYear(next.getFullYear() + 1); break
  }
  return next
}

export const createBill = async (
  userId:      string,
  name:        string,
  amount:      number,
  dueDate:     Date,
  frequency:   BillFrequency,
  description: string | undefined,
  reminderDays: number
) => {
  return prisma.bill.create({
    data: { userId, name, amount, dueDate, frequency, description, reminderDays }
  })
}

export const getUserBills = async (userId: string) => {
  const bills = await prisma.bill.findMany({
    where:   { userId },
    orderBy: { dueDate: 'asc' }
  })

  const now  = new Date()
  return bills.map(bill => {
    const msUntilDue = bill.dueDate.getTime() - now.getTime()
    const daysUntil  = Math.ceil(msUntilDue / (1000 * 60 * 60 * 24))
    const isOverdue  = !bill.isPaid && daysUntil < 0

    return {
      ...bill,
      daysUntilDue: daysUntil,
      isOverdue,
      status: bill.isPaid ? 'PAID' : isOverdue ? 'OVERDUE' : daysUntil <= bill.reminderDays ? 'DUE_SOON' : 'UPCOMING'
    }
  })
}

// Mark bill as paid + create next instance for recurring bills
export const markBillPaid = async (billId: string, userId: string) => {
  const bill = await prisma.bill.findFirst({ where: { id: billId, userId } })
  if (!bill) throw new Error('Bill not found')

  const nextDueDate = calculateNextDueDate(bill.dueDate, bill.frequency)

  // Atomic: mark this as paid + create next instance
  await prisma.$transaction([
    prisma.bill.update({
      where: { id: billId },
      data:  { isPaid: true, lastPaidAt: new Date() }
    }),
    prisma.bill.create({
      data: {
        userId:       bill.userId,
        name:         bill.name,
        amount:       bill.amount,
        dueDate:      nextDueDate,
        frequency:    bill.frequency,
        description:  bill.description,
        reminderDays: bill.reminderDays,
        isPaid:       false,
        reminderSent: false
      }
    })
  ])

  return { nextDueDate }
}

// Get bills grouped by date — used by calendar view
export const getBillsForCalendar = async (userId: string, year: number, month: number) => {
  const start = new Date(year, month - 1, 1)
  const end   = new Date(year, month, 0, 23, 59, 59)

  const bills = await prisma.bill.findMany({
    where: { userId, dueDate: { gte: start, lte: end } },
    orderBy: { dueDate: 'asc' }
  })

  // Group by day number
  const grouped: Record<string, typeof bills> = {}
  bills.forEach(bill => {
    const day = String(bill.dueDate.getDate())
    if (!grouped[day]) grouped[day] = []
    grouped[day].push(bill)
  })

  return grouped
}
