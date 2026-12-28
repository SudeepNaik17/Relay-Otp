import crypto from 'crypto';
import ApiKey from '../models/apiKey.model.js';

function hashApiKey(rawKey) {
  const pepper = process.env.API_KEY_PEPPER || process.env.JWT_SECRET;
  return crypto.createHmac('sha256', pepper).update(rawKey).digest('hex');
}

export async function requireApiKey(req, res, next) {
  try {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : req.headers['x-api-key'];

    if (!token || !token.startsWith('rly_live_')) {
      return res.status(401).json({ code: 'INVALID_API_KEY', message: 'Live API key required' });
    }

    const prefix = token.slice(0, 16);
    const keyHash = hashApiKey(token);

    const record = await ApiKey.findOne({
      prefix,
      keyHash,
      isActive: true,
      revokedAt: null,
    });

    if (!record) {
      return res.status(401).json({ code: 'INVALID_API_KEY', message: 'Invalid or revoked API key' });
    }

    record.lastUsedAt = new Date();
    await record.save();

    req.userId = String(record.userId);
    req.projectId = String(record.projectId);
    req.apiKeyId = String(record.id);
    return next();
  } catch (err) {
    console.error('API_KEY_AUTH_ERROR:', err);
    return res.status(500).json({ message: 'API key verification failed' });
  }
}