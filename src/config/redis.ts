import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

// Check if the URL requires a secure connection
const isSecure = redisUrl.startsWith('rediss://');

export const redis = new Redis(redisUrl, {
  // If it's an Upstash/Cloud URL, explicitly enable TLS
  tls: isSecure ? { rejectUnauthorized: false } : undefined,
  
  // Fail fast: Don't hang for 18 seconds if Redis goes down
  maxRetriesPerRequest: 2, 
  pingInterval: 10000,
  
  retryStrategy(times) {
    // Stop retrying after 3 attempts
    if (times >= 3) return null; 
    return Math.min(times * 50, 1000);
  }
}as any);

let isConnected = false;

redis.on('connect', () => {
  if (!isConnected) {
    console.log('[Redis] Connected to cache successfully ⚡');
    isConnected = true;
  }
});

redis.on('error', (err) => {
  // Prevent spamming the console for minor network blips
  if (err.message.includes('ECONNRESET')) return; 
  console.error('[Redis] Connection Error:', err.message);
});