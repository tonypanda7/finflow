"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const authController_1 = require("../controllers/authController");
const express_1 = require("express");
const router = (0, express_1.Router)();
router.post('/register', authController_1.register);
router.post('/signin', authController_1.signIn);
router.post('/google', authController_1.googleLogin);
// Workflow: Password Reset Link routes
router.post('/forgot-password', authController_1.forgotPassword);
router.get('/reset-password', authController_1.getResetPassword);
router.post('/reset-password', authController_1.postResetPassword);
exports.default = router;
//# sourceMappingURL=auth.js.map