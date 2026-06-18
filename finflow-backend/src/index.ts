import express from 'express'
import dotenv from 'dotenv'
dotenv.config()

import { createServer } from 'node:http'
import authRoutes from './routes/auth'
import transactionRoutes from './routes/transactionRoutes'
import bankRoutes from './routes/bank'
import linkedEmailRoutes from './routes/linkedEmail'
import { StartEmailSnyc,StartReviewNotification} from './jobs/emailSyncJobs'
import { Server } from 'socket.io'

const app = express()
const PORT = process.env.PORT
const httpServer = createServer(app)
export const io = new Server(httpServer, {
    cors: { origin: '*', methods: ['POST', "GET"] }
})

io.on('connection', (socket) => {
    console.log('Client connected:', socket.id)

    socket.on('join', (userId) => {
        socket.join(userId)
    })

    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id)
    })
})

app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

app.use(express.json())
app.use('/api/auth', authRoutes)
app.use('/api/transaction', transactionRoutes)
app.use('/api/bankaccounts', bankRoutes)
app.use('/api/linked-emails', linkedEmailRoutes)
StartEmailSnyc()
StartReviewNotification()

app.get('/', (req, res) => {
    res.json({ message: "finflow api started" })
})
httpServer.listen(PORT, () => {
    console.log(`server running on port : ${PORT}`)
})

