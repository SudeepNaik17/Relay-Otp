import 'dotenv/config';
import http from 'http';
import app from './src/app.js';
import { connectDB } from './src/config/db.config.js';
import { getRedis } from './src/config/redis.config.js';
import { attachSmsRelayWebSocket } from './src/ws/smsRelay.ws.js';

const server = http.createServer(app);
const wss = attachSmsRelayWebSocket(server, { maxPayload: 64 * 1024 });

const PORT = process.env.PORT || 3001;

const startServer = async () => {
  try {
    await connectDB();
    const redis = getRedis();

    await redis.ping();

    server.listen(PORT, () => {
      console.log(`Server started at http://localhost:${PORT}`);
    });
  } catch (e) {
    console.log('Server not started!!', e);
    process.exit(1);
  }
};

startServer();

export { server, wss };