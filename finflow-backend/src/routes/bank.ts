import { protect } from "../middleware/authMiddleware";
import { editAccount,removeAccount,viewAccount,viewAccounts } from "../controllers/bankController";
import { Router } from "express";

const bankRouter = Router()

bankRouter.get('/',protect,viewAccounts)
bankRouter.get('/:id',protect,viewAccount)
bankRouter.put('/',protect,editAccount)
bankRouter.delete('/',protect,removeAccount)

export default bankRouter