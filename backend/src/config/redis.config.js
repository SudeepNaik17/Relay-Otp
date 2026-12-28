import Redis from 'ioredis';

let redis;

export function getRedis() {
  if (redis) return redis;

  const uri = process.env.REDIS_URL;
  if (!uri) {
    throw new Error('Redis uri is empty!');
  }

  redis = new Redis(uri, {
    maxRetriesPerRequest: 3,
    ...(uri.startsWith('rediss://') ? { tls: {} } : {})
  });

  redis.on('error', (err) => {
    console.error('Redis error:', err.message);
  });

  redis.on('ready', () => {
    console.log('Redis ready');
  });

  return redis;
}