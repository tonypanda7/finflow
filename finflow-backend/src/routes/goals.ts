import { Router }   from 'express'
import { protect }  from '../middleware/authMiddleware'
import { addGoal, getGoals, getGoalDetail, updateGoal, deleteGoal, contribute } from '../controllers/goalController'

const router = Router()

router.post('/',              protect, addGoal)
router.get('/',               protect, getGoals)
router.get('/:id',            protect, getGoalDetail)
router.put('/:id',            protect, updateGoal)
router.delete('/:id',         protect, deleteGoal)
router.post('/:id/contribute',protect, contribute)

export default router
