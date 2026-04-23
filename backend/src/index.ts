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

// Socket.IO setup
setupSocketHandlers(io);
setSocketIO(io);
startQueueWorker();

httpServer.listen(config.port, () => {
  console.log(`🚀 AstraNet API running on port ${config.port}`);
});

export { app, io };