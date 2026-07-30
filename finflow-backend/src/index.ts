import express from 'express'
import dotenv from 'dotenv'
dotenv.config()

import { createServer } from 'node:http'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import authRoutes from './routes/auth'
import transactionRoutes from './routes/transactionRoutes'
import bankRoutes from './routes/bank'
import SmsSyncRouter from './routes/smsServiceRouter'
import { StartReviewNotification, StartBillReminders } from './jobs/SyncJobs'
import userRouter from './routes/userRoutes'
import { Server } from 'socket.io'
import analyticalRouter from './routes/analyticalRoutes'
import goalRoutes from './routes/goals'
import billRoutes from './routes/bills'
import { verifyToken } from './utils/jwt'

const app = express()
const PORT = process.env.PORT || 3000
const httpServer = createServer(app)

export const io = new Server(httpServer, {
    cors: { origin: '*', methods: ['POST', 'GET'] }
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

// Enable Helmet for security headers (relaxed CSP for local password reset scripts)
app.use(helmet({
    contentSecurityPolicy: false,
}))

// Enable CORS for frontend and API client testing
app.use(cors({
    origin: '*',
    credentials: true
}))

// Relaxed rate limiting for development authentication testing
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // up to 100 requests per 15 mins per IP
    message: { message: 'Too many authentication attempts. Please try again later.' }
})

app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

app.use(express.json({ limit: '5mb' }))
app.use(express.urlencoded({ limit: '5mb', extended: true }))

app.use('/api/auth', authLimiter, authRoutes)
app.use('/api/transaction', transactionRoutes)
app.use('/api/bankaccounts', bankRoutes)
app.use('/api/sms', SmsSyncRouter)
app.use('/api/user', userRouter)
app.use('/api/analytics', analyticalRouter)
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
