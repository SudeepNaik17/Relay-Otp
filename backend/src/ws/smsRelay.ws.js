import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import SmsDevice from '../models/smsDevice.model.js';

const socketsByDeviceId = new Map();

function hashDeviceKey(rawKey) {
  const pepper = process.env.DEVICE_KEY_PEPPER || '';
  return crypto.createHmac('sha256', pepper).update(rawKey).digest('hex');
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function getDeviceSocket(deviceId) {
  const socket = socketsByDeviceId.get(String(deviceId));
  return socket && socket.readyState === WebSocket.OPEN ? socket : null;
}

export function disconnectDeviceSocket(deviceId) {
  const key = String(deviceId);
  const socket = socketsByDeviceId.get(key);
  if (socket) {
    socketsByDeviceId.delete(key);
    try {
      socket.close(4002, 'Device removed');
    } catch {
      socket.terminate();
    }
  }
}

export function attachSmsRelayWebSocket(server, { maxPayload = 64 * 1024 } = {}) {
  const wss = new WebSocketServer({ noServer: true, maxPayload });

  server.on('upgrade', async (req, socket, head) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      if (url.pathname !== '/ws/sms-device') {
        socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
        socket.destroy();
        return;
      }

      const rawKey = url.searchParams.get('key');
      if (!rawKey) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }

      const keyHash = hashDeviceKey(rawKey);
      const device = await SmsDevice.findOne({ deviceKeyHash: keyHash, isActive: true });
      if (!device) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }

      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req, device);
      });
    } catch {
      socket.write('HTTP/1.1 500 Internal Server Error\r\n\r\n');
      socket.destroy();
    }
  });

  wss.on('connection', async (ws, _req, device) => {
    const deviceId = String(device._id);
    const existing = socketsByDeviceId.get(deviceId);
    if (existing && existing.readyState === WebSocket.OPEN) {
      existing.close(4001, 'Replaced by newer connection');
    }

    socketsByDeviceId.set(deviceId, ws);
    ws.isAlive = true;

    await SmsDevice.updateOne(
      { _id: device._id },
      { $set: { isOnline: true, lastSeenAt: new Date() } }
    );

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg?.type !== 'SMS_STATUS') return;

        const { status } = msg;
        const setFields = { lastSeenAt: new Date() };
        const incFields = {};

        if (status === 'SENT' || status === 'DELIVERED') {
          const day = todayKey();
          incFields[`dailySentCount.${day}`] = 1;
        }

        await SmsDevice.updateOne(
          { _id: device._id },
          {
            $set: setFields,
            ...(Object.keys(incFields).length ? { $inc: incFields } : {}),
          }
        );
      } catch {
        // Ignore malformed JSON frames
      }
    });

    ws.on('close', async () => {
      if (socketsByDeviceId.get(deviceId) === ws) {
        socketsByDeviceId.delete(deviceId);
        await SmsDevice.updateOne(
          { _id: device._id },
          { $set: { isOnline: false, lastSeenAt: new Date() } }
        );
      }
    });
  });

  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (ws.isAlive === false) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30_000);

  wss.on('close', () => clearInterval(heartbeat));

  return wss;
}