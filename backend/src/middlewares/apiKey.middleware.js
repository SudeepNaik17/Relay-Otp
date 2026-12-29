import crypto from 'crypto';
import ApiKey from '../models/apiKey.model.js';
import Project from '../models/project.model.js';
import SmsDevice from '../models/smsDevice.model.js';

function hashApiKey(rawKey) {
  const pepper = process.env.API_KEY_PEPPER || process.env.DEVICE_KEY_PEPPER || '';
  return crypto.createHmac('sha256', pepper).update(rawKey).digest('hex');
}

function timingSafeHexEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

function createApiKeyMiddleware({ requireOnline = true } = {}) {
  return async function apiKeyGuard(req, res, next) {
    try {
      const authHeader = req.headers.authorization || '';
      const bearerKey = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const rawKey = req.headers['x-api-key']?.toString().trim() || bearerKey;

      if (!rawKey || !rawKey.startsWith('rly_live_')) {
        return res.status(401).json({ error: 'Valid API key is required' });
      }

      const computedHash = hashApiKey(rawKey);
      const keyDoc = await ApiKey.findOne({ keyHash: computedHash, isActive: true });

      if (!keyDoc || !timingSafeHexEqual(keyDoc.keyHash, computedHash)) {
        return res.status(401).json({ error: 'Invalid or revoked API key' });
      }

      const project = await Project.findOne({
        _id: keyDoc.projectId,
        userId: keyDoc.userId,
        isActive: true,
      });

      if (!project) {
        return res.status(403).json({ error: 'Project is inactive or missing' });
      }

      const onlineDevice = await SmsDevice.findOne({
        userId: keyDoc.userId,
        isOnline: true,
      });

      if (requireOnline && !onlineDevice) {
        return res.status(503).json({ error: 'No online Android SMS relay device connected' });
      }

      ApiKey.updateOne({ _id: keyDoc._id }, { $set: { lastUsedAt: new Date() } }).catch(() => {});

      req.apiKey = keyDoc;
      req.project = project;
      req.relayDevice = onlineDevice || null;
      return next();
    } catch {
      return res.status(500).json({ error: 'API key verification failed' });
    }
  };
}

export const requireApiKey = createApiKeyMiddleware({ requireOnline: true });
export const requireApiKeyAllowOffline = createApiKeyMiddleware({ requireOnline: false });
