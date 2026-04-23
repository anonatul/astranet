import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config/index.js';
import { authRouter } from './routes/auth.js';
import { scanRouter } from './routes/scan.js';
import { reportRouter } from './routes/report.js';
import { profileRouter } from './routes/profile.js';
import { scheduleRouter } from './routes/schedule.js';
import { setupSocketHandlers } from './services/socket.js';
import { startQueueWorker, setSocketIO } from './services/queue.js';
import Redis from 'ioredis';

import * as net from 'net';
console.log('[Debug] net module:', Object.keys(net));

const _c = (net as any).connect;
if (!_c) {
  console.log('[Debug] No connect property found');
} else {
  console.log('[Debug] connect found, patching...');
  (net as any).connect = (...args: any[]) => {
    console.log('[net.connect] CALLED with:', args);
    return _c.apply(net, args);
  };
}

process.on('unhandledRejection', (reason, promise) => {
  console.error('[Unhandled Rejection] Reason:', reason);
});

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: config.cors.origin,
    methods: ['GET', 'POST'],
  },
});

// Security middleware
app.use(helmet());
app.use(cors({ origin: config.cors.origin }));
app.use(express.json());

// Rate limiter — applied to scan endpoints only, NOT auth
// Auth needs to allow register + login in quick succession
const scanLimiter = rateLimit({
  windowMs: 1000,
  limit: 2,
  message: { error: 'Rate limit exceeded. Max 2 requests per second.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// General API limiter — lenient
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 100,
  message: { error: 'Too many requests. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', apiLimiter);
app.use('/api/scan', scanLimiter);

// Routes
app.use('/api/auth', authRouter);
app.use('/api/scan', scanRouter);
app.use('/api/report', reportRouter);
app.use('/api/profile', profileRouter);
app.use('/api/schedule', scheduleRouter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Debug: Test Redis connection directly
app.get('/api/debug/redis', async (_req, res) => {
  try {
    const redisUrl = config.redis.url;
    const redis = redisUrl ? new Redis(redisUrl) : new Redis({
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password,
    });
    
    const pong = await redis.ping();
    await redis.quit();
    
    res.json({ status: 'ok', ping: pong, url: redisUrl });
  } catch (err: any) {
    res.status(500).json({ 
      error: err.message, 
      code: err.code,
      stack: err.stack,
      redisUrl: config.redis.url,
      redisHost: config.redis.host,
      redisPort: config.redis.port,
    });
  }
});

// Socket.IO setup
console.log('[Main] Setting up Socket.IO...');
setupSocketHandlers(io);
console.log('[Main] Setting socket IO...');
setSocketIO(io);
console.log('[Main] Starting queue worker...');
startQueueWorker();

console.log('[Main] All services started');

httpServer.listen(config.port, () => {
  console.log(`🚀 AstraNet API running on port ${config.port}`);
});

export { app, io };