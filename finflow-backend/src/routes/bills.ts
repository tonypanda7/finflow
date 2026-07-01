import { Router }   from 'express'
import { protect }  from '../middleware/authMiddleware'
import { addBill, getBills, getCalendar, payBill, updateBill, deleteBill } from '../controllers/billController'

const router = Router()

router.post('/',          protect, addBill)
router.get('/',           protect, getBills)
router.get('/calendar',   protect, getCalendar)
router.put('/:id',        protect, updateBill)
router.post('/:id/pay',   protect, payBill)
router.delete('/:id',     protect, deleteBill)

export default router
