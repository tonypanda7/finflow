import { Router } from "express";
import { syncSmsService,getSmsStatus } from "../controllers/smsSyncController";
import { protect } from "../middleware/authMiddleware";

const SmsSyncRouter = Router()

SmsSyncRouter.post('/sync',protect,syncSmsService)
SmsSyncRouter.get('/status',protect,getSmsStatus)

export default SmsSyncRouter