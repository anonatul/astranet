import { Worker, Queue, QueueEvents } from 'bullmq';
import { spawn, Child } from 'child_process';
import { config } from '../config/index.js';
import { PrismaClient } from '@prisma/client';

interface ScanJobData {
  jobId: string;
  targetUrl: string;
  depth: number;
  threads: number;
  userId: string;
}

const prisma = new PrismaClient();

const scanQueue = new Queue<ScanJobData>('scan-jobs', {
  connection: {
    host: config.redis.host,
    port: config.redis.port,
  },
});

const queueEvents = new QueueEvents('scan-jobs', {
  connection: {
    host: config.redis.host,
    port: config.redis.port,
  },
});

let io: any;

export const setSocketIO = (socketIO: any) => {
  io = socketIO;
};

export const addScanJob = async (data: ScanJobData) => {
  await scanQueue.add('scan', data, {
    removeOnComplete: true,
    removeOnFail: false,
  });
};

const processScan = async (data: ScanJobData) => {
  const { jobId, targetUrl, depth, threads, userId } = data;
  
  if (io) {
    io.to(userId).emit('progress', { jobId, status: 'started', message: 'Initializing scan...' });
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

    const child = spawn(pythonPath, args, {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', async (data: Buffer) => {
      const output = data.toString();
      stdout += output;

      try {
        const lines = output.trim().split('\n');
        for (const line of lines) {
          if (line.startsWith('{')) {
            const event = JSON.parse(line);
            
            if (event.type === 'progress') {
              if (io) {
                io.to(userId).emit('progress', { jobId, ...event.data });
              }
            } else if (event.type === 'vulnerability') {
              await prisma.vulnerabilities.create({
                data: {
                  id: crypto.randomUUID(),
                  impacted_job_id: jobId,
                  severity: event.data.severity,
                },
              });

              if (io) {
                io.to(userId).emit('vulnerability', { jobId, ...event.data });
              }
            }
          }
        }
      } catch (e) {
        // Non-JSON output, ignore
      }
    });

    child.stderr.on('data', (data: Buffer) => {
      stderr += data.toString();
    });

    child.on('close', async (code) => {
      if (code === 0) {
        await prisma.scan_Jobs.update({
          where: { job_id: jobId },
          data: { scan_time: new Date() },
        });

        if (io) {
          io.to(userId).emit('complete', { jobId, status: 'completed' });
        }
        resolve();
      } else {
        console.error('Scanner error:', stderr);
        if (io) {
          io.to(userId).emit('complete', { jobId, status: 'failed', error: stderr });
        }
        reject(new Error(stderr));
      }
    });

    child.on('error', (err) => {
      console.error('Child process error:', err);
      if (io) {
        io.to(userId).emit('complete', { jobId, status: 'failed', error: err.message });
      }
      reject(err);
    });
  });
};

export const startQueueWorker = () => {
  const worker = new Worker<ScanJobData>('scan-jobs', processScan, {
    connection: {
      host: config.redis.host,
      port: config.redis.port,
    },
    concurrency: 5,
  });

  worker.on('completed', (job) => {
    console.log(`Job ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    console.error(`Job ${job?.id} failed:`, err);
  });

  return worker;
};

export { scanQueue, queueEvents };