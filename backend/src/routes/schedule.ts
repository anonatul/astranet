import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import prisma from '../models/prisma.js';
import { addScheduledScan, removeScheduledScan } from '../services/queue.js';

export const scheduleRouter = Router();

// POST /api/schedule
scheduleRouter.post(
  '/',
  authMiddleware,
  [
    body('profile_id').isString().notEmpty(),
    body('target_url').isURL(),
    body('cron_expression').isString().notEmpty(),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const profile = await prisma.scanProfile.findFirst({
        where: { profile_id: req.body.profile_id, user_id: req.userId! },
      });

      if (!profile) return res.status(404).json({ error: 'Profile not found' });

      // Create schedule record in DB
      const schedule = await prisma.scheduledScan.create({
        data: {
          user_id: req.userId!,
          profile_id: profile.profile_id,
          target_url: req.body.target_url,
          cron_expression: req.body.cron_expression,
          is_active: true,
        },
      });

      // Insert into BullMQ via queue service
      await addScheduledScan(
        {
          jobId: 'schedule-placeholder', // gets replaced anyway
          targetUrl: schedule.target_url,
          depth: profile.depth,
          threads: profile.threads,
          userId: schedule.user_id,
          profileId: profile.profile_id,
          headers: profile.headers || undefined,
          cookies: profile.cookies || undefined,
          loginMacro: profile.login_macro || undefined,
          engines: profile.engines || undefined,
        },
        schedule.cron_expression,
        schedule.schedule_id
      );

      res.status(201).json(schedule);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to create scheduled scan' });
    }
  }
);

// GET /api/schedule
scheduleRouter.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const schedules = await prisma.scheduledScan.findMany({
      where: { user_id: req.userId! },
      include: { profile: { select: { name: true } } },
      orderBy: { created_at: 'desc' },
    });
    res.json(schedules);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch scheduled scans' });
  }
});

// DELETE /api/schedule/:id
scheduleRouter.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const schedule = await prisma.scheduledScan.findFirst({
      where: { schedule_id: req.params.id, user_id: req.userId! },
    });

    if (!schedule) return res.status(404).json({ error: 'Schedule not found' });

    // Remove from BullMQ
    await removeScheduledScan(schedule.schedule_id);

    // Delete from DB
    await prisma.scheduledScan.delete({
      where: { schedule_id: schedule.schedule_id },
    });

    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete schedule' });
  }
});
