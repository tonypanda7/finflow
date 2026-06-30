"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const transactionController_1 = require("../controllers/transactionController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const express_1 = require("express");
const reviewController_1 = require("../controllers/reviewController");
const TransactionRouter = (0, express_1.Router)();
TransactionRouter.post('/', authMiddleware_1.protect, transactionController_1.addTransaction);
TransactionRouter.get('/', authMiddleware_1.protect, transactionController_1.viewTransactions);
TransactionRouter.get('/review', authMiddleware_1.protect, reviewController_1.getReviewQueue);
TransactionRouter.get('/review/count', authMiddleware_1.protect, reviewController_1.getReviewCount);
TransactionRouter.get('/:id', authMiddleware_1.protect, transactionController_1.viewTransaction);
TransactionRouter.put('/:id', authMiddleware_1.protect, transactionController_1.updateTransactions);
TransactionRouter.delete('/:id', authMiddleware_1.protect, transactionController_1.removeTransactions);
TransactionRouter.post('/:id/correct', authMiddleware_1.protect, reviewController_1.correctCategory);
exports.default = TransactionRouter;
//# sourceMappingURL=transactionRoutes.js.map