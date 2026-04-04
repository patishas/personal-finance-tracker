import { Router, Request, Response, NextFunction } from 'express';
import { body, query, validationResult } from 'express-validator';
import { prisma } from '../db/client';
import { authMiddleware } from '../middleware/auth';

export const budgetsRouter = Router();

budgetsRouter.use(authMiddleware);

async function computeBudgetWithUtilization(budget: any, userId: string) {
  const [y, m] = budget.month.split('-').map(Number);
  const startDate = new Date(Date.UTC(y, m - 1, 1));
  const endDate = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));

  const result = await prisma.transaction.aggregate({
    where: {
      userId,
      categoryId: budget.categoryId,
      date: { gte: startDate, lte: endDate },
    },
    _sum: { amount: true },
  });

  const spentAmount = Number(result._sum.amount || 0);
  const limitAmount = Number(budget.limitAmount);
  const utilizationPercent = limitAmount > 0 ? Math.round((spentAmount / limitAmount) * 100) : 0;

  return {
    ...budget,
    limitAmount,
    spentAmount,
    utilizationPercent,
    isOverBudget: spentAmount > limitAmount,
  };
}

// POST /api/budgets
budgetsRouter.post(
  '/',
  [
    body('categoryId').notEmpty().withMessage('categoryId is required'),
    body('month')
      .matches(/^\d{4}-\d{2}$/)
      .withMessage('Month must be in YYYY-MM format'),
    body('limitAmount').isFloat({ gt: 0 }).withMessage('limitAmount must be positive'),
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
      const { categoryId, month, limitAmount } = req.body;
      const userId = req.user!.userId;

      const category = await prisma.category.findFirst({
        where: { id: categoryId, userId },
      });

      if (!category) {
        return res.status(422).json({ error: 'Invalid category' });
      }

      if (category.type === 'income') {
        return res.status(422).json({ error: 'Budgets can only be set for expense categories' });
      }

      try {
        const budget = await prisma.budget.create({
          data: { userId, categoryId, month, limitAmount },
          include: { category: { select: { name: true, color: true } } },
        });

        const enriched = await computeBudgetWithUtilization(budget, userId);
        return res.status(201).json(enriched);
      } catch (err: any) {
        if (err.code === 'P2002') {
          return res.status(409).json({ error: 'Budget already exists for this category and month' });
        }
        throw err;
      }
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/budgets?month=YYYY-MM
budgetsRouter.get(
  '/',
  [query('month').matches(/^\d{4}-\d{2}$/).withMessage('month must be YYYY-MM')],
  async (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ error: 'month query param required in YYYY-MM format' });
    }

    try {
      const userId = req.user!.userId;
      const month = req.query.month as string;

      const budgets = await prisma.budget.findMany({
        where: { userId, month },
        include: { category: { select: { name: true, color: true } } },
      });

      const enriched = await Promise.all(
        budgets.map((b) => computeBudgetWithUtilization(b, userId))
      );

      return res.json(enriched);
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/budgets/:id
budgetsRouter.patch(
  '/:id',
  [body('limitAmount').isFloat({ gt: 0 }).withMessage('limitAmount must be positive')],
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
      const existing = await prisma.budget.findFirst({
        where: { id: req.params.id, userId },
      });

      if (!existing) {
        return res.status(404).json({ error: 'Budget not found' });
      }

      const budget = await prisma.budget.update({
        where: { id: req.params.id },
        data: { limitAmount: req.body.limitAmount },
        include: { category: { select: { name: true, color: true } } },
      });

      const enriched = await computeBudgetWithUtilization(budget, userId);
      return res.json(enriched);
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/budgets/:id
budgetsRouter.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const existing = await prisma.budget.findFirst({
      where: { id: req.params.id, userId },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Budget not found' });
    }

    await prisma.budget.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
});
