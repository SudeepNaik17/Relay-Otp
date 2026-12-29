import express from 'express';
import cookieParser from 'cookie-parser';
import authRoute from './routes/auth.route.js';
import projectRoutes from './routes/project.route.js';
const app = express();


//middlewares
app.use(express.json());
app.use(cookieParser());
app.use('/api/user', authRoute);
app.use('/api/projects', projectRoutes)

export default app;