"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const smsSyncController_1 = require("../controllers/smsSyncController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const SmsSyncRouter = (0, express_1.Router)();
SmsSyncRouter.post('/sync', authMiddleware_1.protect, smsSyncController_1.syncSmsService);
SmsSyncRouter.get('/status', authMiddleware_1.protect, smsSyncController_1.getSmsStatus);
exports.default = SmsSyncRouter;
//# sourceMappingURL=smsServiceRouter.js.map