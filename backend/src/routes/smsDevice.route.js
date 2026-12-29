import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
  pairDevice,
  listDevices,
  toggleDeviceActive,
  deleteDevice,
} from '../controllers/smsDevice.controller.js';

const deviceRoute = Router();

deviceRoute.use(requireAuth);

deviceRoute.post('/pair', pairDevice);
deviceRoute.get('/', listDevices);
deviceRoute.patch('/:deviceId/active', toggleDeviceActive);
deviceRoute.delete('/:deviceId', deleteDevice);

export default deviceRoute;