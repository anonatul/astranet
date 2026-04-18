import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { generateReport } from '../services/report.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/:jobId', authMiddleware, async (req: AuthRequest, res: Response) => {
  const { jobId } = req.params;
  const format = (req.query.format as string) || 'html';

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

    const report = await generateReport(job, vulnerabilities, format as 'pdf' | 'html');

    if (format === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=report-${jobId}.pdf`);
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