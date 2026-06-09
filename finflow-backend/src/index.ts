import express from 'express'
import dotenv from 'dotenv'


dotenv.config()
import authRoutes from './routes/auth'
import transactionRoutes from './routes/transactionRoutes' 
import bankRoutes from './routes/bank'
import linkedEmailRoutes from './routes/linkedEmail'
import { StartEmailSnyc } from './jobs/emailSyncJobs'

const app = express()
const PORT = process.env.PORT 

app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

app.use(express.json())
app.use('/api/auth',authRoutes)
app.use('/api/transaction',transactionRoutes)
app.use('/api/bankaccounts',bankRoutes)
app.use('/api/linked-emails', linkedEmailRoutes)
StartEmailSnyc()

app.get('/',(req,res)=>{
    res.json({message : "finflow api started"})
})
app.listen(PORT,()=>{
    console.log(`server running on port : ${PORT}`)
})

