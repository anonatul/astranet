import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import prisma from '../models/prisma.js';

export const profileRouter = Router();

// POST /api/profile
profileRouter.post(
  '/',
  authMiddleware,
  [
    body('name').isString().notEmpty(),
    body('depth').optional().isInt({ min: 1, max: 3 }),
    body('threads').optional().isInt({ min: 1, max: 10 }),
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

    try {
      const profile = await prisma.scanProfile.create({
        data: {
          user_id: req.userId!,
          name: req.body.name,
          depth: req.body.depth ?? 2,
          threads: req.body.threads ?? 5,
          headers: req.body.headers || null,
          cookies: req.body.cookies || null,
          login_macro: req.body.login_macro || null,
          engines: req.body.engines || null,
        },
      });
      res.status(201).json(profile);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to create profile' });
    }
  }
);

// GET /api/profile
profileRouter.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const profiles = await prisma.scanProfile.findMany({
      where: { user_id: req.userId! },
      orderBy: { created_at: 'desc' },
    });
    res.json(profiles);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profiles' });
  }
});

// GET /api/profile/:id
profileRouter.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const profile = await prisma.scanProfile.findFirst({
      where: { profile_id: req.params.id, user_id: req.userId! },
    });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// PUT /api/profile/:id
profileRouter.put('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.scanProfile.findFirst({
      where: { profile_id: req.params.id, user_id: req.userId! },
    });
    if (!existing) return res.status(404).json({ error: 'Profile not found' });

    const profile = await prisma.scanProfile.update({
      where: { profile_id: req.params.id },
      data: req.body,
    });
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// DELETE /api/profile/:id
profileRouter.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.scanProfile.findFirst({
      where: { profile_id: req.params.id, user_id: req.userId! },
    });
    if (!existing) return res.status(404).json({ error: 'Profile not found' });

    await prisma.scanProfile.delete({
      where: { profile_id: req.params.id },
    });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete profile' });
  }
});
