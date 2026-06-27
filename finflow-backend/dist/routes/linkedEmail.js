"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middleware/authMiddleware");
const linkedEmailController_1 = require("../controllers/linkedEmailController");
const router = (0, express_1.Router)();
router.get('/gmail/connect', authMiddleware_1.protect, linkedEmailController_1.connectGmail);
router.get('/gmail/callback', linkedEmailController_1.GmailCallBack); // no protect — Google calls this, not your app
router.get('/', authMiddleware_1.protect, linkedEmailController_1.getLinkedEmail);
router.put('/:id/primary', authMiddleware_1.protect, linkedEmailController_1.makePrimary);
router.post('/sync', authMiddleware_1.protect, linkedEmailController_1.triggerSync);
exports.default = router;
//# sourceMappingURL=linkedEmail.js.map