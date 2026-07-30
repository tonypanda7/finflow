import { register, signIn, forgotPassword, getResetPassword, postResetPassword, googleLogin } from "../controllers/authController";
import { Router } from "express";

const router = Router()

router.post('/register', register)
router.post('/signin', signIn)
router.post('/google', googleLogin)

// Workflow: Password Reset Link routes
router.post('/forgot-password', forgotPassword)
router.get('/reset-password', getResetPassword)
router.post('/reset-password', postResetPassword)

export default router