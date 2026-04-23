import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { addScanJob } from '../services/queue.js';
import prisma from '../models/prisma.js';

const router = Router();

// POST /api/scan — Start a new scan
router.post(
  '/',
  authMiddleware,
  [
    body('targetUrl').isURL().withMessage('Valid URL required'),
    body('depth').optional().isInt({ min: 1, max: 3 }).withMessage('Depth must be 1-3'),
    body('threads').optional().isInt({ min: 1, max: 10 }).withMessage('Threads must be 1-10'),
    body('profile_id').optional().isString(),
    body('headers').optional().isString(),
    body('cookies').optional().isString(),
    body('login_macro').optional().isString(),
    body('engines').optional().isString(),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { targetUrl, depth = 2, threads = 5, profile_id, headers, cookies, login_macro, engines } = req.body;

    try {
      let effectiveDepth = depth;
      let effectiveThreads = threads;
      let effectiveHeaders = headers ?? null;
      let effectiveCookies = cookies ?? null;
      let effectiveLoginMacro = login_macro ?? null;
      let effectiveEngines = engines ?? null;

      if (profile_id) {
        const profile = await prisma.scanProfile.findFirst({
          where: { profile_id, user_id: req.userId! },
        });
        if (!profile) {
          return res.status(404).json({ error: 'Profile not found' });
        }

        effectiveDepth = req.body.depth ?? profile.depth;
        effectiveThreads = req.body.threads ?? profile.threads;
        effectiveHeaders = headers ?? profile.headers ?? null;
        effectiveCookies = cookies ?? profile.cookies ?? null;
        effectiveLoginMacro = login_macro ?? profile.login_macro ?? null;
        effectiveEngines = engines ?? profile.engines ?? null;
      }

      const job = await prisma.scanJob.create({
        data: {
          user_id: req.userId!,
          target_url: targetUrl,
          status: 'queued',
          depth: effectiveDepth,
          threads: effectiveThreads,
          profile_id,
          headers: effectiveHeaders,
          cookies: effectiveCookies,
          login_macro_json: effectiveLoginMacro,
          engines: effectiveEngines,
        },
      });

      await addScanJob({
        jobId: job.job_id,
        targetUrl,
        depth: effectiveDepth,
        threads: effectiveThreads,
        userId: req.userId!,
        profileId: profile_id,
        headers: effectiveHeaders || undefined,
        cookies: effectiveCookies || undefined,
        loginMacro: effectiveLoginMacro || undefined,
        engines: effectiveEngines || undefined,
      });

      res.status(202).json({
        jobId: job.job_id,
        status: 'queued',
        targetUrl,
        depth: effectiveDepth,
        threads: effectiveThreads,
        profile_id,
      });
    } catch (error) {
      console.error('Scan error:', error);
      res.status(500).json({ error: 'Scan failed to start' });
    }
  }
);

// GET /api/scan — List all scans for the current user
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const jobs = await prisma.scanJob.findMany({
      where: { user_id: req.userId! },
      include: {
        vulnerabilities: {
          select: { id: true, severity: true, type: true },
        },
        technologies: {
          select: { id: true, name: true, category: true },
        },
      },
      orderBy: { created_at: 'desc' },
      take: 50,
    });

    const result = jobs.map((job) => ({
      jobId: job.job_id,
      targetUrl: job.target_url,
      status: job.status,
      depth: job.depth,
      threads: job.threads,
      scanTime: job.scan_time,
      createdAt: job.created_at,
      vulnerabilityCount: job.vulnerabilities.length,
      technologyCount: job.technologies.length,
      severityCounts: {
        critical: job.vulnerabilities.filter((v) => v.severity === 'critical').length,
        high: job.vulnerabilities.filter((v) => v.severity === 'high').length,
        medium: job.vulnerabilities.filter((v) => v.severity === 'medium').length,
        low: job.vulnerabilities.filter((v) => v.severity === 'low').length,
        info: job.vulnerabilities.filter((v) => v.severity === 'info').length,
      },
      technologies: job.technologies.map((t) => ({
        name: t.name,
        category: t.category,
      })),
    }));

    res.json(result);
  } catch (error) {
    console.error('List scans error:', error);
    res.status(500).json({ error: 'Failed to list scans' });
  }
});

// GET /api/scan/:jobId — Get scan details
router.get('/:jobId', authMiddleware, async (req: AuthRequest, res: Response) => {
  const { jobId } = req.params;

  try {
    const job = await prisma.scanJob.findUnique({
      where: { job_id: jobId },
      include: { 
        vulnerabilities: true,
        technologies: true,
      },
    });

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    if (job.user_id !== req.userId) {
      console.log('[Scan] Access denied:', { jobUserId: job.user_id, requestUserId: req.userId });
      return res.status(403).json({ error: 'Access denied to this scan' });
    }

    res.json({
      jobId: job.job_id,
      targetUrl: job.target_url,
      status: job.status,
      depth: job.depth,
      threads: job.threads,
      scanTime: job.scan_time,
      createdAt: job.created_at,
      errorMessage: job.error_message,
      vulnerabilities: job.vulnerabilities.map((v) => ({
        id: v.id,
        type: v.type,
        severity: v.severity,
        description: v.description,
        url: v.url,
        param: v.param,
        evidence: v.evidence,
        cvssScore: v.cvss_score,
      })),
      technologies: job.technologies.map((t) => ({
        id: t.id,
        name: t.name,
        category: t.category,
        confidence: t.confidence,
      })),
    });
  } catch (error) {
    console.error('Get job error:', error);
    res.status(500).json({ error: 'Failed to get job' });
  }
});

export { router as scanRouter };