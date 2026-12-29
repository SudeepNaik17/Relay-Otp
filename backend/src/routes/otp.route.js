import { Router } from 'express';
import { requireApiKey } from '../middlewares/apiKey.middleware.js';
import { sendOtp, verifyOtp, getOtpStatus } from '../controllers/otp.controller.js';

const otpRoute = Router();

otpRoute.use(requireApiKey);

otpRoute.post('/send', sendOtp);
otpRoute.post('/verify', verifyOtp);
otpRoute.get('/status', getOtpStatus);

export default otpRoute;