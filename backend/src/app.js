import express from 'express';
import cookieParser from 'cookie-parser';
import authRoute from './routes/auth.route.js';
import projectRoutes from './routes/project.route.js';
import smsDeviceRoutes from './routes/smsDevice.route.js';
import otpRoute from './routes/otp.route.js';

const app = express();

app.use(express.json());
app.use(cookieParser());

app.get('/health', (_req, res) => {
  res.status(200).json({ ok: true });
});

app.use('/api/user', authRoute);
app.use('/api/projects', projectRoutes);
app.use('/api/devices', smsDeviceRoutes);
app.use('/api/v1/otp', otpRoute);

export default app;