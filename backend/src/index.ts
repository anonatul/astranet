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
import { setupSocketHandlers } from './services/socket.js';

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: config.cors.origin,
    methods: ['GET', 'POST'],
  },
});

app.use(helmet());
app.use(cors({ origin: config.cors.origin }));
app.use(express.json());

const limiter = rateLimit({
  windowMs: 1000,
  limit: 1,
  message: { error: 'Rate limit exceeded. 1 request per second allowed.' },
});
app.use('/api/', limiter);

app.use('/api/auth', authRouter);
app.use('/api/scan', scanRouter);
app.use('/api/report', reportRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

setupSocketHandlers(io);

httpServer.listen(config.port, () => {
  console.log(`🚀 AstraNet API running on port ${config.port}`);
});

export { app, io };