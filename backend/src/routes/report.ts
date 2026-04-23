import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { generateReport } from '../services/report.js';
import prisma from '../models/prisma.js';

const router = Router();

// GET /api/report/:jobId?format=pdf|html
router.get('/:jobId', authMiddleware, async (req: AuthRequest, res: Response) => {
  const { jobId } = req.params;
  const format = (req.query.format as string) || 'html';

  if (!['pdf', 'html'].includes(format)) {
    return res.status(400).json({ error: 'Format must be pdf or html' });
  }

  try {
    const job = await prisma.scanJob.findUnique({
      where: { job_id: jobId },
      include: { vulnerabilities: true },
    });

    if (!job || job.user_id !== req.userId) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const report = await generateReport(job, job.vulnerabilities, format as 'pdf' | 'html');

    if (format === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=astranet-report-${jobId}.pdf`);
      res.send(report);
    } else {
      res.setHeader('Content-Type', 'text/html');
      res.send(report);
    }
  } catch (error) {
    console.error('Report error:', error);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

export { router as reportRouter };