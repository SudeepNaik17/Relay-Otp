import express from 'express';
import cookieParser from 'cookie-parser';
import authRoute from './routes/auth.route.js';

const app = express();


//middlewares
app.use(express.json());
app.use(cookieParser());
app.use('/api/user', authRoute);


export default app;