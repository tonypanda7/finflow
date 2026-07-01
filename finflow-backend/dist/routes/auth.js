"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const authController_1 = require("../controllers/authController");
const express_1 = require("express");
const router = (0, express_1.Router)();
router.post('/register', authController_1.register);
router.post('/signin', authController_1.signIn);
exports.default = router;
//# sourceMappingURL=auth.js.map