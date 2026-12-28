import crypto from 'crypto';
import SmsDevice from '../models/smsDevice.model.js';
import { getRedis } from '../config/redis.config.js';

const E164_REGEX = /^\+[1-9]\d{7,14}$/;
const HOURLY_LIMIT = Number(process.env.SMS_HOURLY_LIMIT || 5);

function hashOtp(otp, phone, purpose) {
  const pepper = process.env.OTP_PEPPER || process.env.JWT_SECRET;
  return crypto
    .createHmac('sha256', pepper)
    .update(`${phone}:${purpose}:${otp}`)
    .digest('hex');
}

function generateOtp(length) {
  const min = 10 ** (length - 1);
  const max = 10 ** length;
  return String(crypto.randomInt(min, max));
}

// Wire this to your Android WebSocket relay hub (from demo/controllers/smsGateway.controller.js)
async function dispatchOtpToDevice(device, payload) {
  // Example: relayHub.sendToDevice(device._id.toString(), payload)
  return Boolean(device);
}

export async function sendOtp(req, res) {
  try {
    const { phone, purpose = 'verification', expiresIn = 300, length = 6 } = req.body;

    if (!phone || !E164_REGEX.test(phone)) {
      return res.status(400).json({ code: 'INVALID_PHONE', message: 'Valid E.164 phone is required' });
    }

    const ttl = Number(expiresIn);
    if (!Number.isInteger(ttl) || ttl < 60 || ttl > 900) {
      return res.status(400).json({ message: 'expiresIn must be between 60 and 900 seconds' });
    }

    if (![4, 6].includes(Number(length))) {
      return res.status(400).json({ message: 'length must be 4 or 6' });
    }

    const redis = getRedis();
    const rateKey = `sms:rl:${req.userId}:${phone}`;
    const currentCount = await redis.incr(rateKey);
    if (currentCount === 1) {
      await redis.expire(rateKey, 3600);
    }
    if (currentCount > HOURLY_LIMIT) {
      return res.status(429).json({
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Per-recipient hourly SMS limit reached',
      });
    }

    const device = await SmsDevice.findOne({
      userId: req.userId,
      isActive: true,
      status: 'online',
    }).sort({ lastSeenAt: -1 });

    if (!device) {
      return res.status(503).json({
        code: 'DEVICE_OFFLINE',
        message: 'No active Android SIM relay device connected',
      });
    }

    const messageId = `msg_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const otp = generateOtp(Number(length));
    const otpKey = `otp:sms:${req.projectId}:${phone}:${purpose}`;
    const statusKey = `otp:status:${req.projectId}:${messageId}`;

    await redis.set(
      otpKey,
      JSON.stringify({ hash: hashOtp(otp, phone, purpose), attempts: 0 }),
      'EX',
      ttl
    );

    const statusRecord = {
      messageId,
      phone,
      status: 'queued',
      simSlot: device.simSlot ?? 0,
      sentAt: null,
      createdAt: new Date().toISOString(),
    };
    await redis.set(statusKey, JSON.stringify(statusRecord), 'EX', 86400);

    await dispatchOtpToDevice(device, {
      messageId,
      phone,
      simSlot: device.simSlot ?? 0,
      body: `Your RelayOTP verification code is ${otp}. Valid for ${Math.round(ttl / 60)} minutes.`,
    });

    return res.status(200).json({
      success: true,
      messageId,
      phone,
      status: 'queued',
      expiresIn: ttl,
    });
  } catch (err) {
    console.error('SEND_OTP_ERROR:', err);
    return res.status(500).json({ message: 'Failed to queue OTP SMS' });
  }
}

export async function verifyOtp(req, res) {
  try {
    const { phone, otp, purpose = 'verification' } = req.body;

    if (!phone || !E164_REGEX.test(phone)) {
      return res.status(400).json({ code: 'INVALID_PHONE', message: 'Valid E.164 phone is required' });
    }
    if (!otp) {
      return res.status(400).json({ message: 'OTP is required' });
    }

    const redis = getRedis();
    const otpKey = `otp:sms:${req.projectId}:${phone}:${purpose}`;
    const raw = await redis.get(otpKey);

    if (!raw) {
      return res.status(400).json({ verified: false, message: 'OTP expired or not found' });
    }

    const record = JSON.parse(raw);
    if ((record.attempts || 0) >= 5) {
      await redis.del(otpKey);
      return res.status(429).json({ verified: false, message: 'Too many failed attempts' });
    }

    const expected = Buffer.from(record.hash, 'hex');
    const actual = Buffer.from(hashOtp(String(otp).trim(), phone, purpose), 'hex');
    const matches = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);

    if (!matches) {
      const ttl = await redis.ttl(otpKey);
      record.attempts = (record.attempts || 0) + 1;
      await redis.set(otpKey, JSON.stringify(record), 'EX', ttl > 0 ? ttl : 60);
      return res.status(401).json({ verified: false, message: 'Invalid OTP' });
    }

    await redis.del(otpKey);
    return res.status(200).json({
      success: true,
      verified: true,
      phone,
    });
  } catch (err) {
    console.error('VERIFY_OTP_ERROR:', err);
    return res.status(500).json({ message: 'OTP verification failed' });
  }
}

export async function getOtpStatus(req, res) {
  try {
    const { messageId } = req.params;
    const redis = getRedis();
    const raw = await redis.get(`otp:status:${req.projectId}:${messageId}`);

    if (!raw) {
      return res.status(404).json({ code: 'MESSAGE_NOT_FOUND', message: 'OTP message not found' });
    }

    const record = JSON.parse(raw);
    return res.status(200).json({
      success: true,
      messageId: record.messageId,
      phone: record.phone,
      status: record.status,
      simSlot: record.simSlot,
      sentAt: record.sentAt,
    });
  } catch (err) {
    console.error('OTP_STATUS_ERROR:', err);
    return res.status(500).json({ message: 'Failed to fetch OTP status' });
  }
}