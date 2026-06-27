"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middleware/authMiddleware");
const goalController_1 = require("../controllers/goalController");
const router = (0, express_1.Router)();
router.post('/', authMiddleware_1.protect, goalController_1.addGoal);
router.get('/', authMiddleware_1.protect, goalController_1.getGoals);
router.get('/:id', authMiddleware_1.protect, goalController_1.getGoalDetail);
router.put('/:id', authMiddleware_1.protect, goalController_1.updateGoal);
router.delete('/:id', authMiddleware_1.protect, goalController_1.deleteGoal);
router.post('/:id/contribute', authMiddleware_1.protect, goalController_1.contribute);
exports.default = router;
//# sourceMappingURL=goals.js.map