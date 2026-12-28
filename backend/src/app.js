import express from 'express';
import authRoute  from './routes/auth.route.js';
const app=express();


//middleares
app.use(express.json());
app.use('/api/user',authRoute);

export default app;