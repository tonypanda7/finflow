import express from 'express'
import dotenv from 'dotenv'
dotenv.config()

import { createServer } from 'node:http'
import authRoutes from './routes/auth'
import transactionRoutes from './routes/transactionRoutes'
import bankRoutes from './routes/bank'
import SmsSyncRouter from './routes/smsServiceRouter'
import { StartReviewNotification,StartBillReminders} from './jobs/SyncJobs'
import userRouter from './routes/userRoutes'
import { Server } from 'socket.io'
import analyticalRouter from './routes/analyticalRoutes'
import goalRoutes from './routes/goals'
import billRoutes from './routes/bills'
import { verifyToken } from './utils/jwt'


const app = express()
const PORT = process.env.PORT
const httpServer = createServer(app)
export const io = new Server(httpServer, {
    cors: { origin: '*', methods: ['POST', "GET"] }
})

io.use((socket, next) => {
    try {
        const token = socket.handshake.auth?.token
        if (typeof token !== 'string') {
            return next(new Error('Authentication required'))
        }

        const { userId } = verifyToken(token) as { userId: string }
        socket.data.userId = userId
        next()
    } catch {
        next(new Error('Invalid authentication token'))
    }
})

io.on('connection', (socket) => {
    console.log('Client connected:', socket.id)
    socket.join(socket.data.userId as string)

    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id)
    })
})

app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ limit: '50mb', extended: true }))
app.use('/api/auth', authRoutes)
app.use('/api/transaction', transactionRoutes)
app.use('/api/bankaccounts', bankRoutes)
app.use('/api/sms',SmsSyncRouter)
app.use('/api/user',userRouter)
app.use('/api/analytics',analyticalRouter)
app.use('/api/goals', goalRoutes)
app.use('/api/bills', billRoutes)
StartReviewNotification()
StartBillReminders()

app.get('/', (req, res) => {
    res.json({ message: "finflow api started" })
})
httpServer.listen(PORT, () => {
    console.log(`server running on port : ${PORT}`)
})

