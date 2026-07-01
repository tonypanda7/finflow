import { protect } from "../middleware/authMiddleware";
import { editAccount,removeAccount,viewAccount,viewAccounts } from "../controllers/bankController";
import { Router } from "express";

const bankRouter = Router()

bankRouter.get('/',protect,viewAccounts)
bankRouter.get('/:id',protect,viewAccount)
bankRouter.put('/:id',protect,editAccount)
bankRouter.delete('/:id',protect,removeAccount)

export default bankRouter