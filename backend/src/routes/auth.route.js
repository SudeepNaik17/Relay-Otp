import { Router } from 'express';
import { googleAuth, getCurrentUser, logout } from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';

const authRoute = Router();
    
authRoute.post('/google', googleAuth);
authRoute.get('/me', requireAuth, getCurrentUser);
authRoute.post('/logout', logout);

export default authRoute;