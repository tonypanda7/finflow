import cron from 'node-cron'
import prisma from '../services/prisma'
import { io } from '../index'

export const StartReviewNotification = ()=>{
    cron.schedule('* * * * *',async()=>{
        const now = new Date()
        const hour = String(now.getHours()).padStart(2,'0')
        const min = String(now.getMinutes()).padStart(2,'0')
        const time = `${hour}:${min}`

        const users = await prisma.user.findMany({where:{dailyReviewTime:time},select:{id:true}})

        for (const {id:userId} of users ){
            const count = await prisma.transaction.count({where:{userId,needsReview:true}})

            // Emit via Socket.io — React Native listens for this event
            io.to(userId).emit('review_reminder', {
                count,
                message: `You have ${count} transaction${count > 1 ? 's' : ''} to review. Don't forget to add cash transactions!`
            })

            console.log(`[Review] Sent review reminder to ${userId} — ${count} pending`)
        }
    })
}

export const StartBillReminders = () => {
  // Runs every day at 9 AM
  cron.schedule('0 9 * * *', async () => {
    console.log('[Bills] Running bill reminder check...')

    const now      = new Date()
    const in3Days  = new Date()
    in3Days.setDate(in3Days.getDate() + 3)

    // Find all unpaid bills due within next 3 days (per each bill's reminderDays setting)
    const bills = await prisma.bill.findMany({
      where: {
        isPaid:       false,
        reminderSent: false,
        dueDate:      { lte: in3Days, gte: now }
      },
      include: { user: { select: { id: true } } }
    })

    for (const bill of bills) {
      const msUntilDue = bill.dueDate.getTime() - now.getTime()
      const daysUntil  = Math.ceil(msUntilDue / (1000 * 60 * 60 * 24))

      if (daysUntil > bill.reminderDays) continue

      io.to(bill.user.id).emit('bill_reminder', {
        billId:  bill.id,
        name:    bill.name,
        amount:  bill.amount,
        dueDate: bill.dueDate,
        daysUntil,
        message: `Your bill "${bill.name}" is due in ${daysUntil} day${daysUntil !== 1 ? 's' : ''}`
      })

      // Mark reminder as sent so we don't spam
      await prisma.bill.update({
        where: { id: bill.id },
        data:  { reminderSent: true }
      })
    }

    console.log(`[Bills] Sent reminders for ${bills.length} bills`)
  })
}