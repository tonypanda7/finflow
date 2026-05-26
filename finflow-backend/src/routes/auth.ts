import { register,signIn } from "../controllers/authController";
import { Router } from "express";

const router = Router()

router.post('/register',register)
router.post('/signin',signIn)

export default router