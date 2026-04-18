import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  },
  
  database: {
    url: process.env.DATABASE_URL || 'postgresql://astranet:astranet@localhost:5432/astranet',
  },
  
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
  },
  
  scanner: {
    maxDepth: parseInt(process.env.MAX_DEPTH || '3', 10),
    maxThreads: parseInt(process.env.MAX_THREADS || '10', 10),
    rateLimit: parseInt(process.env.RATE_LIMIT || '1000', 10),
    pythonPath: process.env.PYTHON_PATH || 'python3',
    scannerScript: process.env.SCANNER_SCRIPT || './scanner/src/main.py',
  },
  
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  },
};