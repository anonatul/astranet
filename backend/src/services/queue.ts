import { Worker, Queue, QueueEvents, Job } from 'bullmq';
import { spawn, ChildProcess } from 'child_process';
import { config } from '../config/index.js';
import prisma from '../models/prisma.js';
import type { Server } from 'socket.io';

interface ScanJobData {
  jobId: string;
  targetUrl: string;
  depth: number;
  threads: number;
  userId: string;
  profileId?: string;
  headers?: string;
  cookies?: string;
  loginMacro?: string;
  engines?: string;
}

console.log('[Queue] Redis config:', { url: config.redis.url, host: config.redis.host, port: config.redis.port, hasPassword: !!config.redis.password });

function parseRedisUrl(url: string): { host: string; port: number; password?: string } {
  if (!url) {
    return { host: config.redis.host, port: config.redis.port };
  }
  try {
    const urlStr = url.startsWith('redis://') ? url : `redis://${url}`;
    const parsed = new URL(urlStr);
    return {
      host: parsed.hostname,
      port: parseInt(parsed.port || '6379', 10),
      password: parsed.password || config.redis.password,
    };
  } catch {
    return { host: config.redis.host, port: config.redis.port };
  }
}

const redisConnection = config.redis.url 
  ? parseRedisUrl(config.redis.url)
  : {
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password,
    };

console.log('[Queue] Redis connection:', redisConnection);

let scanQueue: Queue<ScanJobData>;
try {
  scanQueue = new Queue<ScanJobData>('scan-jobs', {
    connection: redisConnection,
  });
  console.log('[Queue] scanQueue created successfully');
} catch (err: any) {
  console.error('[Queue] Failed to create scanQueue:', err.message);
  throw err;
}

let queueEvents: QueueEvents;
try {
  queueEvents = new QueueEvents('scan-jobs', {
    connection: redisConnection,
  });
  console.log('[Queue] queueEvents created successfully');
} catch (err: any) {
  console.error('[Queue] Failed to create queueEvents:', err.message);
  throw err;
}

let io: Server | null = null;

export const setSocketIO = (socketIO: Server) => {
  io = socketIO;
};

export const addScanJob = async (data: ScanJobData) => {
  await scanQueue.add('scan', data, {
    removeOnComplete: 100,
    removeOnFail: 50,
    attempts: 1,
  });
};

export const addScheduledScan = async (data: ScanJobData, cron: string, scheduleId: string) => {
  await scanQueue.add('scheduled-scan', data, {
    repeat: { pattern: cron },
    jobId: `schedule:${scheduleId}`,
  });
};

export const removeScheduledScan = async (scheduleId: string) => {
  const repeatableJobs = await scanQueue.getRepeatableJobs();
  const job = repeatableJobs.find((j) => j.id === `schedule:${scheduleId}`);
  if (job) {
    await scanQueue.removeRepeatableByKey(job.key);
  }
};

const processScan = async (job: Job<ScanJobData>) => {
  let { jobId, targetUrl, depth, threads, userId, profileId, headers, cookies, loginMacro, engines } = job.data;
  
  if (job.name === 'scheduled-scan') {
    const newJob = await prisma.scanJob.create({
      data: {
        user_id: userId,
        target_url: targetUrl,
        status: 'queued',
        depth,
        threads,
        profile_id: profileId,
        headers,
        cookies,
        login_macro_json: loginMacro,
        engines,
      },
    });
    jobId = newJob.job_id;
  }

  // Update status to scanning
  await prisma.scanJob.update({
    where: { job_id: jobId },
    data: { status: 'scanning' },
  });

  if (io) {
    io.to(userId).emit('progress', { jobId, status: 'started', message: `Initializing scan of ${targetUrl}...` });
  }

  const scannerPath = config.scanner.scannerScript;
  const pythonPath = config.scanner.pythonPath;

  return new Promise<void>((resolve, reject) => {
    const args = [
      scannerPath,
      '--url', targetUrl,
      '--depth', depth.toString(),
      '--threads', threads.toString(),
      '--job-id', jobId,
    ];

    if (headers) {
      args.push('--headers', headers);
    }
    if (cookies) {
      args.push('--cookies', cookies);
    }
    if (loginMacro) {
      args.push('--login-macro', loginMacro);
    }
    if (engines) {
      args.push('--engines', engines);
    }

    console.log(`[Scanner] Spawning: ${pythonPath} ${args.join(' ')}`);

    const child: ChildProcess = spawn(pythonPath, args, {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stderr = '';

    child.stdout?.on('data', async (chunk: Buffer) => {
      const output = chunk.toString();

      const lines = output.trim().split('\n');
      for (const line of lines) {
        if (!line.startsWith('{')) continue;
        
        try {
          const event = JSON.parse(line);
          
          if (event.type === 'progress') {
            if (io) {
              io.to(userId).emit('progress', { jobId, ...event.data });
            }
          } else if (event.type === 'vulnerability' || event.type === 'technology') {
            const dataType = event.data?.type || '';
            
            if (dataType === 'Technology') {
              await prisma.technology.create({
                data: {
                  impacted_job_id: jobId,
                  name: event.data.name || 'Unknown',
                  category: event.data.category || 'Unknown',
                  confidence: event.data.confidence || 'medium',
                },
              });
            } else {
              await prisma.vulnerability.create({
                data: {
                  impacted_job_id: jobId,
                  type: event.data.type || 'Unknown',
                  severity: event.data.severity || 'info',
                  description: event.data.description || null,
                  url: event.data.url || null,
                  param: event.data.param || null,
                  evidence: event.data.evidence || null,
                  cvss_score: event.data.cvss_score || null,
                },
              });
            }

            if (io) {
              io.to(userId).emit('vulnerability', { jobId, ...event.data });
            }
          }
        } catch (parseError) {
          // Non-JSON line, skip
        }
      }
    });

    child.stderr?.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    child.on('close', async (code) => {
      if (code === 0) {
        await prisma.scanJob.update({
          where: { job_id: jobId },
          data: { status: 'completed', scan_time: new Date() },
        });

        if (io) {
          io.to(userId).emit('complete', { jobId, status: 'completed' });
        }
        resolve();
      } else {
        const errorMsg = stderr.slice(0, 500);
        console.error(`[Scanner] Job ${jobId} failed (exit ${code}):`, errorMsg);
        
        await prisma.scanJob.update({
          where: { job_id: jobId },
          data: { status: 'failed', error_message: errorMsg },
        });

        if (io) {
          io.to(userId).emit('complete', { jobId, status: 'failed', error: errorMsg });
        }
        reject(new Error(errorMsg));
      }
    });

    child.on('error', async (err) => {
      console.error('[Scanner] Child process error:', err);
      
      await prisma.scanJob.update({
        where: { job_id: jobId },
        data: { status: 'failed', error_message: err.message },
      });

      if (io) {
        io.to(userId).emit('complete', { jobId, status: 'failed', error: err.message });
      }
      reject(err);
    });
  });
};

export const startQueueWorker = () => {
  const worker = new Worker<ScanJobData>('scan-jobs', async (job) => {
    await processScan(job);
  }, {
    connection: redisConnection,
    concurrency: 3,
  });

  worker.on('completed', (job) => {
    console.log(`[Queue] Job ${job.id} completed successfully`);
  });

  worker.on('failed', (job, err) => {
    console.error(`[Queue] Job ${job?.id} failed:`, err.message, err.stack);
  });

  // Cleanup stale jobs stuck in 'scanning' from previous crashes
  cleanupStaleJobs();

  console.log('[Queue] BullMQ worker started, listening for scan jobs...');
  return worker;
};

const cleanupStaleJobs = async () => {
  try {
    const staleThreshold = new Date(Date.now() - 10 * 60 * 1000); // 10 min ago
    const staleJobs = await prisma.scanJob.updateMany({
      where: {
        status: 'scanning',
        updated_at: { lt: staleThreshold },
      },
      data: {
        status: 'failed',
        error_message: 'Job timed out — server may have restarted during scan.',
      },
    });

    if (staleJobs.count > 0) {
      console.log(`[Queue] Cleaned up ${staleJobs.count} stale job(s)`);
    }
  } catch (err: any) {
    console.error('[Queue] Stale job cleanup error:', err.message, err.stack);
  }
};

export { scanQueue, queueEvents };