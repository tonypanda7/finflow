"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const userController_1 = require("../controllers/userController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const userRouter = (0, express_1.Router)();
userRouter.get('/profile', authMiddleware_1.protect, userController_1.getProfile);
userRouter.put('/settings', authMiddleware_1.protect, userController_1.updateSettings);
exports.default = userRouter;
//# sourceMappingURL=userRoutes.js.map