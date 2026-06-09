import { Router } from 'express'
import { protect } from '../middleware/authMiddleware'
import { connectGmail, GmailCallBack, getLinkedEmail, makePrimary,triggerSync } from '../controllers/linkedEmailController'

const router = Router()

router.get('/gmail/connect',protect, connectGmail)
router.get('/gmail/callback', GmailCallBack)    // no protect — Google calls this, not your app
router.get('/', protect, getLinkedEmail)
router.put('/:id/primary', protect, makePrimary)
router.post('/sync',protect,triggerSync)

export default router