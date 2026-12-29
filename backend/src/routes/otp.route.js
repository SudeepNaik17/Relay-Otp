import { Router } from 'express';
import { requireApiKey, requireApiKeyAllowOffline } from '../middlewares/apiKey.middleware.js';
import { sendOtp, verifyOtp, getOtpStatus, getRelayStatus } from '../controllers/otp.controller.js';

const otpRoute = Router();

otpRoute.get('/relay-status', requireApiKeyAllowOffline, getRelayStatus);
otpRoute.post('/send', requireApiKey, sendOtp);
otpRoute.post('/verify', requireApiKeyAllowOffline, verifyOtp);
otpRoute.get('/status', requireApiKeyAllowOffline, getOtpStatus);

export default otpRoute;
