import prisma from "./prisma";

export const getGoalAnalytics =  (goal:{targetAmount:number,savedAmount:number,deadline:Date|null,createdAt:Date}) =>{
    const remaining = goal.targetAmount-goal.savedAmount
    const progress = Math.min(
        Math.round((goal.savedAmount / goal.targetAmount) * 100),
        100
    )

    if (!goal.deadline||remaining<=0){
        return {progress,remaining,daysLeft:null,weeksRequirement:null,monthsRequirement:null,isOnTrack:remaining<=0,isOverdue:false,status:remaining<=0?'COMPLETED':"NO_DEADLINE"}
    }

    const now          = new Date()
    const msLeft       = goal.deadline.getTime() - now.getTime()
    const daysLeft     = Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24)))
    const weeksLeft    = daysLeft / 7
    const monthsLeft   = daysLeft / 30.44

    const weeklyRequired  = weeksLeft  > 0 ? Math.ceil(remaining / weeksLeft)  : null
    const monthlyRequired = monthsLeft > 0 ? Math.ceil(remaining / monthsLeft) : null

    // On-track check: expected savings at this point in time
    const totalDays       = Math.ceil((goal.deadline.getTime() - goal.createdAt.getTime()) / (1000 * 60 * 60 * 24))
    const daysElapsed     = totalDays - daysLeft
    const expectedSaved   = totalDays > 0 ? Math.floor((daysElapsed / totalDays) * goal.targetAmount) : 0
    const isOnTrack       = goal.savedAmount >= expectedSaved
    const isOverdue       = daysLeft === 0 && remaining > 0

    return {
        progress,
        remaining,
        daysLeft,
        weeklyRequired,
        monthlyRequired,
        isOnTrack,
        isOverdue,
        expectedSaved,
        status: isOverdue ? 'OVERDUE' : isOnTrack ? 'ON_TRACK' : 'BEHIND'
    }
}

//crud operations
export const createGoal = async (
  userId:       string,
  name:         string,
  targetAmount: number,
  emoji:        string,
  description:  string | undefined,
  deadline:     Date   | undefined
) => {
  return prisma.goal.create({
    data: { userId, name, targetAmount, savedAmount: 0, emoji, description, deadline }
  })
}

export const getUserGoals = async (userId: string) => {
  const goals = await prisma.goal.findMany({
    where:   { userId, isCompleted: false },
    orderBy: { createdAt: 'desc' },
    include: { contributions: { orderBy: { createdAt: 'desc' }, take: 3 } }
  })

  return goals.map(g => ({
    ...g,
    insights: getGoalAnalytics(g)
  }))
}

export const contributeToGoal = async(userId:string,goalId:string,amount:number,note:string|undefined)=>{
    const goal = await prisma.goal.findFirst({where:{id:goalId,userId}})
    if (!goal) throw new Error('goal not found')
    if(goal.isCompleted) throw new Error ('goal completed')

    const newSaved = goal.savedAmount+amount
    const isComplete = newSaved>=goal.targetAmount

    await prisma.$transaction([
        prisma.goal.update({
            where:{id:goalId},
            data:{savedAmount:newSaved,isCompleted:isComplete,completedAt:isComplete?new Date():null}
        }),
        prisma.goalContribution.create({data:{userId,goalId,amount,note}})
    ])

    return {newSaved,isComplete}
}

export const getGoalImpactWarning = async (userId: string, expenseAmount: number) => {
    const goals = await prisma.goal.findMany({
        where: { userId, isCompleted: false }
    })

    const warnings: { goalId: string; name: string; emoji: string; message: string }[] = []

    for (const goal of goals) {
        const remaining = goal.targetAmount - goal.savedAmount
        if (remaining <= 0) continue

        if (!goal.deadline) continue

        const now = new Date()
        const msLeft = goal.deadline.getTime() - now.getTime()
        const daysLeft = Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24)))
        if (daysLeft === 0) continue

        const dailyRequired = remaining / daysLeft
        const weeklyRequired = dailyRequired * 7

        // Warn if this single expense exceeds a week's worth of required savings
        if (expenseAmount >= weeklyRequired) {
            warnings.push({
                goalId: goal.id,
                name: goal.name,
                emoji: goal.emoji,
                message: `This expense (₹${(expenseAmount / 100).toFixed(0)}) exceeds your weekly savings target of ₹${(weeklyRequired / 100).toFixed(0)} for "${goal.name}"`
            })
        }
    }

    return warnings
}