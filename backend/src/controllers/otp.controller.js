import crypto from 'crypto';
import { getRedis } from '../config/redis.config.js';
import { getDeviceSocket } from '../ws/smsRelay.ws.js';
import SmsDevice from '../models/smsDevice.model.js';

function hashOtp(phone, otp) {
  const pepper = process.env.OTP_PEPPER || '';
  return crypto
    .createHmac('sha256', pepper)
    .update(`${phone}:${otp}`)
    .digest('hex');
}

function timingSafeEqualStr(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

function redisKey(projectId, phone) {
  return `otp:${projectId}:${phone}`;
}

export async function sendOtp(req, res) {
  try {
    const { phone, ttlSeconds = 300, template } = req.body || {};
    if (!phone) {
      return res.status(400).json({ error: 'phone is required' });
    }

    const socket = getDeviceSocket(req.relayDevice._id);
    if (!socket) {
      return res.status(503).json({ error: 'Android relay socket is not open' });
    }

    const normalizedPhone = String(phone).trim();
    const ttl = Math.min(Math.max(Number(ttlSeconds) || 300, 30), 900);
    const otp = String(crypto.randomInt(100000, 1000000));
    const requestId = `otp_${crypto.randomBytes(8).toString('hex')}`;
    const otpHash = hashOtp(normalizedPhone, otp);

    const redis = getRedis();
    const key = redisKey(req.project._id, normalizedPhone);

    await redis.set(
      key,
      JSON.stringify({ requestId, otpHash, attempts: 0, maxAttempts: 5, status: 'DISPATCHED' }),
      'EX',
      ttl
    );

    const minutes = Math.ceil(ttl / 60);
    const baseTemplate =
      typeof template === 'string' && template.trim()
        ? template.trim()
        : 'Your OTP is {{otp}}. Valid for {{minutes}} min.';

    let message = baseTemplate
      .replaceAll('{{otp}}', otp)
      .replaceAll('{{code}}', otp)
      .replaceAll('{{minutes}}', String(minutes));

    if (!message.includes(otp)) {
      message = `${message} OTP: ${otp}`.trim();
    }

    socket.send(
      JSON.stringify({
        type: 'SEND_SMS',
        requestId,
        phone: normalizedPhone,
        message,
        deviceId: String(req.relayDevice._id),
      })
    );

    return res.status(202).json({
      requestId,
      expiresInSeconds: ttl,
      deviceId: req.relayDevice._id,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to send OTP' });
  }
}

export async function verifyOtp(req, res) {
  try {
    const { phone, otp } = req.body || {};
    if (!phone || !otp) {
      return res.status(400).json({ error: 'phone and otp are required' });
    }

    const normalizedPhone = String(phone).trim();
    const redis = getRedis();
    const key = redisKey(req.project._id, normalizedPhone);
    const raw = await redis.get(key);
    if (!raw) {
      return res.status(400).json({ valid: false, error: 'OTP expired or not found' });
    }

    const record = JSON.parse(raw);
    if (record.attempts >= record.maxAttempts) {
      return res.status(429).json({ valid: false, error: 'Max verification attempts exceeded' });
    }

    const expectedHash = hashOtp(normalizedPhone, String(otp).trim());
    const ok = timingSafeEqualStr(record.otpHash, expectedHash);

    if (!ok) {
      record.attempts += 1;
      const remainingTtl = Math.max(await redis.ttl(key), 1);
      await redis.set(key, JSON.stringify(record), 'EX', remainingTtl);
      return res.status(400).json({ valid: false, error: 'Invalid OTP' });
    }

    await redis.del(key);
    return res.json({ valid: true, requestId: record.requestId });
  } catch {
    return res.status(500).json({ error: 'Failed to verify OTP' });
  }
}

export async function getOtpStatus(req, res) {
  try {
    const { phone } = req.query;
    if (!phone) {
      return res.status(400).json({ error: 'phone query param is required' });
    }

    const normalizedPhone = String(phone).trim();
    const redis = getRedis();
    const key = redisKey(req.project._id, normalizedPhone);
    const raw = await redis.get(key);
    if (!raw) {
      return res.status(404).json({ status: 'EXPIRED_OR_MISSING' });
    }

    const record = JSON.parse(raw);
    const ttl = await redis.ttl(key);
    return res.json({
      requestId: record.requestId,
      status: record.status,
      attempts: record.attempts,
      expiresInSeconds: Math.max(ttl, 0),
    });
  } catch {
    return res.status(500).json({ error: 'Failed to read OTP status' });
  }
}

export async function getRelayStatus(req, res) {
  try {
    const devices = await SmsDevice.find({ userId: req.apiKey.userId })
      .select('label lastSeenAt isActive isOnline')
      .sort({ isOnline: -1, lastSeenAt: -1 });

    const sanitized = devices.map((device) => ({
      deviceId: String(device._id),
      label: device.label,
      lastSeenAt: device.lastSeenAt || null,
      isActive: Boolean(device.isActive),
      isOnline: Boolean(device.isOnline),
    }));

    const onlineCount = sanitized.filter((d) => d.isOnline).length;

    return res.status(200).json({
      online: onlineCount > 0,
      onlineCount,
      devices: sanitized.map(({ deviceId, label, lastSeenAt, isActive }) => ({
        deviceId,
        label,
        lastSeenAt,
        isActive,
      })),
    });
  } catch {
    return res.status(500).json({ error: 'Failed to fetch relay status' });
  }
}