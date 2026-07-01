import { addTransaction,viewTransaction,viewTransactions,updateTransactions,removeTransactions } from "../controllers/transactionController";
import { protect } from "../middleware/authMiddleware";
import { Router } from "express";
import { getReviewQueue, correctCategory, getReviewCount } from '../controllers/reviewController'

const TransactionRouter =  Router()

TransactionRouter.post('/',protect,addTransaction)
TransactionRouter.get('/',protect,viewTransactions)

TransactionRouter.get('/review',        protect, getReviewQueue)
TransactionRouter.get('/review/count',  protect, getReviewCount)

TransactionRouter.get('/:id',protect,viewTransaction)
TransactionRouter.put('/:id',protect,updateTransactions)
TransactionRouter.delete('/:id',protect,removeTransactions)
TransactionRouter.post('/:id/correct',  protect, correctCategory)

export default TransactionRouter