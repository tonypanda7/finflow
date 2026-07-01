import { Router } from "express"
import { updateSettings, getProfile } from "../controllers/userController"
import { protect } from "../middleware/authMiddleware"

const userRouter = Router()

userRouter.get('/profile', protect, getProfile)
userRouter.put('/settings', protect, updateSettings)

export default userRouter