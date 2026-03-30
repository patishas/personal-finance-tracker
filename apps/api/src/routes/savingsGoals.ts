import { Router, Request, Response, NextFunction } from 'express';
import { body, validationResult } from 'express-validator';
import { prisma } from '../db/client';
import { authMiddleware } from '../middleware/auth';

export const savingsGoalsRouter = Router();

savingsGoalsRouter.use(authMiddleware);

function computeGoal(goal: any) {
  const target = Number(goal.targetAmount);
  const current = Number(goal.currentAmount);
  const progressPercent = target > 0 ? Math.min(Math.round((current / target) * 100), 100) : 0;
  const isComplete = current >= target;
  return { ...goal, targetAmount: target, currentAmount: current, progressPercent, isComplete };
}

// POST /api/savings-goals
savingsGoalsRouter.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('targetAmount').isFloat({ gt: 0 }).withMessage('targetAmount must be positive'),
    body('currentAmount').optional().isFloat({ min: 0 }).withMessage('currentAmount must be >= 0'),
    body('deadline').optional().isISO8601().withMessage('deadline must be a valid date'),
  ],
  async (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({
        error: 'Validation failed',
        details: errors.array().map((e) => ({ field: (e as any).path, message: e.msg })),
      });
    }

    try {
      const { name, targetAmount, currentAmount, deadline } = req.body;
      const goal = await prisma.savingsGoal.create({
        data: {
          userId: req.user!.userId,
          name,
          targetAmount,
          currentAmount: currentAmount || 0,
          deadline: deadline ? new Date(deadline) : null,
        },
      });

      return res.status(201).json(computeGoal(goal));
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/savings-goals
savingsGoalsRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const goals = await prisma.savingsGoal.findMany({
      where: { userId: req.user!.userId },
      orderBy: [{ deadline: 'asc' }],
    });

    // Goals with null deadline should appear last
    const withDeadline = goals.filter((g) => g.deadline !== null);
    const withoutDeadline = goals.filter((g) => g.deadline === null);
    const sorted = [...withDeadline, ...withoutDeadline];

    return res.json(sorted.map(computeGoal));
  } catch (err) {
    next(err);
  }
});

// PATCH /api/savings-goals/:id
savingsGoalsRouter.patch(
  '/:id',
  [
    body('currentAmount').optional().isFloat({ min: 0 }).withMessage('currentAmount must be >= 0'),
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('targetAmount').optional().isFloat({ gt: 0 }).withMessage('targetAmount must be positive'),
    body('deadline').optional().isISO8601(),
  ],
  async (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({
        error: 'Validation failed',
        details: errors.array().map((e) => ({ field: (e as any).path, message: e.msg })),
      });
    }

    try {
      const userId = req.user!.userId;
      const existing = await prisma.savingsGoal.findFirst({
        where: { id: req.params.id, userId },
      });

      if (!existing) {
        return res.status(404).json({ error: 'Savings goal not found' });
      }

      const { currentAmount, name, targetAmount, deadline } = req.body;
      const updateData: any = {};
      if (currentAmount !== undefined) updateData.currentAmount = currentAmount;
      if (name !== undefined) updateData.name = name;
      if (targetAmount !== undefined) updateData.targetAmount = targetAmount;
      if (deadline !== undefined) updateData.deadline = new Date(deadline);

      const goal = await prisma.savingsGoal.update({
        where: { id: req.params.id },
        data: updateData,
      });

      return res.json(computeGoal(goal));
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/savings-goals/:id
savingsGoalsRouter.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const existing = await prisma.savingsGoal.findFirst({
      where: { id: req.params.id, userId },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Savings goal not found' });
    }

    await prisma.savingsGoal.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
});
