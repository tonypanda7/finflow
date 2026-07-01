"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middleware/authMiddleware");
const billController_1 = require("../controllers/billController");
const router = (0, express_1.Router)();
router.post('/', authMiddleware_1.protect, billController_1.addBill);
router.get('/', authMiddleware_1.protect, billController_1.getBills);
router.get('/calendar', authMiddleware_1.protect, billController_1.getCalendar);
router.put('/:id', authMiddleware_1.protect, billController_1.updateBill);
router.post('/:id/pay', authMiddleware_1.protect, billController_1.payBill);
router.delete('/:id', authMiddleware_1.protect, billController_1.deleteBill);
exports.default = router;
//# sourceMappingURL=bills.js.map