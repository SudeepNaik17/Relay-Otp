import express from 'express';
import cookieParser from 'cookie-parser';
import authRoute from './routes/auth.route.js';
import router from './routes/otp.route.js';
const app = express();


//middleares
app.use(express.json());
app.use(cookieParser());
app.use('/api/user', authRoute);
app.use('/api/v1/otp',router);

export default app;