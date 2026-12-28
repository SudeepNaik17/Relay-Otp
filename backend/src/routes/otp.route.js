import { Router } from 'express';
import { requireApiKey } from '../middlewares/apiKey.middleware.js';
import { sendOtp, verifyOtp, getOtpStatus } from '../controllers/otp.controller.js';

const router = Router();

router.use(requireApiKey);
router.post('/send', sendOtp);
router.post('/verify', verifyOtp);
router.get('/status/:messageId', getOtpStatus);

export default router;