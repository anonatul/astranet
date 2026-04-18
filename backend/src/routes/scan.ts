import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { addScanJob } from '../services/queue.js';

const router = Router();
const prisma = new PrismaClient();

router.post(
  '/',
  authMiddleware,
  [
    body('targetUrl').isURL().withMessage('Valid URL required'),
    body('depth').optional().isInt({ min: 1, max: 3 }).withMessage('Depth must be 1-3'),
    body('threads').optional().isInt({ min: 1, max: 10 }).withMessage('Threads must be 1-10'),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { targetUrl, depth = 2, threads = 5 } = req.body;

    try {
      const job = await prisma.scan_Jobs.create({
        data: {
          job_id: crypto.randomUUID(),
          user_id: req.userId!,
          scan_time: new Date(),
        },
      });

      await addScanJob({
        jobId: job.job_id,
        targetUrl,
        depth,
        threads,
        userId: req.userId!,
      });

      res.status(202).json({
        jobId: job.job_id,
        status: 'queued',
        targetUrl,
        depth,
        threads,
      });
    } catch (error) {
      console.error('Scan error:', error);
      res.status(500).json({ error: 'Scan failed to start' });
    }
  }
);

router.get('/:jobId', authMiddleware, async (req: AuthRequest, res: Response) => {
  const { jobId } = req.params;

  try {
    const job = await prisma.scan_Jobs.findUnique({
      where: { job_id: jobId },
      include: { vulnerabilities: true },
    });

    if (!job || job.user_id !== req.userId) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const vulnerabilities = await prisma.vulnerabilities.findMany({
      where: { impacted_job_id: jobId },
    });

    res.json({
      jobId: job.job_id,
      status: job.scan_time ? 'completed' : 'pending',
      targetUrl: job.scan_time,
      scanTime: job.scan_time,
      vulnerabilities,
    });
  } catch (error) {
    console.error('Get job error:', error);
    res.status(500).json({ error: 'Failed to get job' });
  }
});

export { router as scanRouter };