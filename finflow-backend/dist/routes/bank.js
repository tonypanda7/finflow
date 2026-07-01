"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const authMiddleware_1 = require("../middleware/authMiddleware");
const bankController_1 = require("../controllers/bankController");
const express_1 = require("express");
const bankRouter = (0, express_1.Router)();
bankRouter.get('/', authMiddleware_1.protect, bankController_1.viewAccounts);
bankRouter.get('/:id', authMiddleware_1.protect, bankController_1.viewAccount);
bankRouter.put('/:id', authMiddleware_1.protect, bankController_1.editAccount);
bankRouter.delete('/:id', authMiddleware_1.protect, bankController_1.removeAccount);
exports.default = bankRouter;
//# sourceMappingURL=bank.js.map