import cron from 'node-cron'
import prisma from '../services/prisma'
import { syncEmailforUser } from '../services/syncServices'
import { io } from '../index'

const batch_size=5

const batchUserSync = async (userIds:string[],batch_size:number)=>{

    for(let i=0;i<userIds.length;i+=batch_size){

        const batchUsers = userIds.slice(i,i+batch_size)
    
        await Promise.allSettled(batchUsers.map(userId=>
            syncEmailforUser(userId).catch(err =>
                console.error(`Sync failed for ${userId}:`, err.message)
                )
            )  
        )

    }
}

export const StartEmailSnyc = ()=>{
    cron.schedule('0 */4 * * *',async() => {

        console.log('Scheduled sync started...')

        const users = await prisma.user.findMany({select:{id:true}})
        const usersArray =users.map(u=>u.id)
        await batchUserSync(usersArray,batch_size).catch(err =>
            console.error('Cron batch error:', err.message)
        )
    })

}

export const StartReviewNotification = ()=>{
    cron.schedule('* * * * *',async()=>{
        const now = new Date()
        const hour = String(now.getHours()).padStart(2,'0')
        const min = String(now.getMinutes()).padStart(2,'0')
        const time = `${hour}:${min}`

        const users = await prisma.user.findMany({where:{dailyReviewTime:time},select:{id:true}})

        for (const {id:userId} of users ){
            const count = await prisma.transaction.count({where:{userId,needsReview:true}})

            if (count === 0) continue

        // Emit via Socket.io — React Native listens for this event
        io.to(userId).emit('review_reminder', {
            count,
            message: `You have ${count} transaction${count > 1 ? 's' : ''} to review`
        })

        console.log(`[Review] Sent review reminder to ${userId} — ${count} pending`)
        }
    })
}