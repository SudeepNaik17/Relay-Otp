import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
  pairDevice,
  listDevices,
  toggleDeviceActive,
} from '../controllers/smsDevice.controller.js';

const deviceRoute = Route();

deviceRoute.use(requireAuth);

deviceRoute.post('/pair', pairDevice);
deviceRoute.get('/', listDevices);
deviceRoute.patch('/:deviceId/active', toggleDeviceActive);

export default deviceRoute;