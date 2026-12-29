import crypto from 'crypto';
import SmsDevice from '../models/smsDevice.model.js';
import { disconnectDeviceSocket } from '../ws/smsRelay.ws.js';

function hashDeviceKey(rawKey) {
  const pepper = process.env.DEVICE_KEY_PEPPER || '';
  return crypto.createHmac('sha256', pepper).update(rawKey).digest('hex');
}

export async function pairDevice(req, res) {
  try {
    const userId = req.user?._id || req.user?.id;
    const label = (req.body?.label || 'Android Relay').trim();

    const rawKey = `rly_dev_${crypto.randomBytes(24).toString('hex')}`;
    const prefix = rawKey.slice(0, 16);
    const deviceKeyHash = hashDeviceKey(rawKey);

    const device = await SmsDevice.create({
      userId,
      label,
      prefix,
      deviceKeyHash,
      isActive: true,
      isOnline: false,
    });

    return res.status(201).json({
      device: {
        id: device._id,
        label: device.label,
        prefix: device.prefix,
        isActive: device.isActive,
        isOnline: device.isOnline,
        createdAt: device.createdAt,
      },
      deviceKey: rawKey,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to pair SMS device' });
  }
}

export async function listDevices(req, res) {
  try {
    const userId = req.user?._id || req.user?.id;
    const devices = await SmsDevice.find({ userId })
      .select('-deviceKeyHash')
      .sort({ createdAt: -1 });

    return res.json({ devices });
  } catch {
    return res.status(500).json({ error: 'Failed to fetch SMS devices' });
  }
}

export async function toggleDeviceActive(req, res) {
  try {
    const userId = req.user?._id || req.user?.id;
    const { deviceId } = req.params;
    const { isActive } = req.body || {};

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ error: 'isActive boolean is required' });
    }

    const updated = await SmsDevice.findOneAndUpdate(
      { _id: deviceId, userId },
      {
        $set: {
          isActive,
          ...(isActive ? {} : { isOnline: false }),
        },
      },
      { returnDocument: 'after' }
    ).select('-deviceKeyHash');

    if (!updated) {
      return res.status(404).json({ error: 'Device not found' });
    }

    return res.json({ device: updated });
  } catch {
    return res.status(500).json({ error: 'Failed to update device status' });
  }
}

export async function deleteDevice(req, res) {
  try {
    const userId = req.user?._id || req.user?.id || req.userId;
    const { deviceId } = req.params;

    const deleted = await SmsDevice.findOneAndDelete({ _id: deviceId, userId });
    if (!deleted) {
      return res.status(404).json({ error: 'Device not found' });
    }

    disconnectDeviceSocket(deviceId);

    return res.status(200).json({ message: 'Device removed', id: deviceId });
  } catch {
    return res.status(500).json({ error: 'Failed to remove SMS device' });
  }
}