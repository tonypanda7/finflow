import cron from 'node-cron'
import prisma from '../services/prisma'
import { syncEmailforUser } from '../services/syncServices'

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