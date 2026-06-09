import { addTransaction,viewTransaction,viewTransactions,updateTransactions,removeTransactions } from "../controllers/transactionController";
import { protect } from "../middleware/authMiddleware";
import { Router } from "express";

const TransactionRouter =  Router()

TransactionRouter.post('/',protect,addTransaction)
TransactionRouter.get('/',protect,viewTransactions)
TransactionRouter.get('/:id',protect,viewTransaction)
TransactionRouter.put('/:id',protect,updateTransactions)
TransactionRouter.delete('/:id',protect,removeTransactions)

export default TransactionRouter