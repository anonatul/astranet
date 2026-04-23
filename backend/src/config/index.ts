import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

// Resolve scanner path relative to process.cwd() (project root when run from backend/)
const projectRoot = path.resolve(process.cwd(), '..');

function parseRedisUrl(url: string | undefined): { url: string; password?: string } {
  if (!url) return { url: '' };
  try {
    const parsed = new URL(url);
    const pw = parsed.password;
    if (pw) {
      parsed.password = '***';
      return { url: parsed.toString(), password: pw };
    }
  } catch {}
  return { url: url || '' };
}

const redisParsed = parseRedisUrl(process.env.REDIS_URL);

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
    expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as string,
    refreshExpiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || '30d') as string,
  },
  
  database: {
    url: process.env.DATABASE_URL || 'postgresql://astranet:astranet@localhost:5432/astranet',
  },
  
  redis: {
    url: redisParsed.url || `redis://${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || '6379'}`,
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || redisParsed.password,
  },
  
  scanner: {
    maxDepth: parseInt(process.env.MAX_DEPTH || '3', 10),
    maxThreads: parseInt(process.env.MAX_THREADS || '10', 10),
    rateLimit: parseInt(process.env.RATE_LIMIT || '1000', 10),
    pythonPath: process.env.PYTHON_PATH || 'python3',
    scannerScript: process.env.SCANNER_SCRIPT || path.join(projectRoot, 'scanner', 'src', 'main.py'),
  },
  
  cors: {
    origin: process.env.NODE_ENV === 'production' 
      ? 'https://astranet-delta.vercel.app'
      : (process.env.CORS_ORIGIN || 'http://localhost:5173'),
  },
};