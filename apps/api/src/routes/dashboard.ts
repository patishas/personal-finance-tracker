import { Router, Request, Response, NextFunction } from 'express';
import { query, validationResult } from 'express-validator';
import { prisma } from '../db/client';
import { authMiddleware } from '../middleware/auth';

export const dashboardRouter = Router();

dashboardRouter.use(authMiddleware);

// GET /api/dashboard/summary?month=YYYY-MM
dashboardRouter.get(
  '/summary',
  [query('month').matches(/^\d{4}-\d{2}$/).withMessage('month must be in YYYY-MM format')],
  async (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ error: 'month query param required in YYYY-MM format' });
    }

    try {
      const userId = req.user!.userId;
      const month = req.query.month as string;
      const [y, m] = month.split('-').map(Number);
      const startDate = new Date(Date.UTC(y, m - 1, 1));
      const endDate = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));

      const transactions = await prisma.transaction.findMany({
        where: { userId, date: { gte: startDate, lte: endDate } },
        include: { category: { select: { type: true } } },
      });

      let totalIncome = 0;
      let totalExpenses = 0;

      for (const txn of transactions) {
        const amount = Number(txn.amount);
        if (txn.category.type === 'income') totalIncome += amount;
        else totalExpenses += amount;
      }

      const savingsGoals = await prisma.savingsGoal.findMany({
        where: { userId },
        orderBy: [{ deadline: 'asc' }],
      });

      const withDeadline = savingsGoals.filter((g) => g.deadline !== null);
      const withoutDeadline = savingsGoals.filter((g) => g.deadline === null);

      const goalsData = [...withDeadline, ...withoutDeadline].map((g) => {
        const target = Number(g.targetAmount);
        const current = Number(g.currentAmount);
        return {
          id: g.id,
          name: g.name,
          targetAmount: target,
          currentAmount: current,
          progressPercent: target > 0 ? Math.min(Math.round((current / target) * 100), 100) : 0,
        };
      });

      return res.json({
        totalIncome,
        totalExpenses,
        netBalance: totalIncome - totalExpenses,
        savingsGoals: goalsData,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/dashboard/spending-by-category?month=YYYY-MM
dashboardRouter.get(
  '/spending-by-category',
  [query('month').matches(/^\d{4}-\d{2}$/).withMessage('month must be in YYYY-MM format')],
  async (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ error: 'month query param required in YYYY-MM format' });
    }

    try {
      const userId = req.user!.userId;
      const month = req.query.month as string;
      const [y, m] = month.split('-').map(Number);
      const startDate = new Date(Date.UTC(y, m - 1, 1));
      const endDate = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));

      const transactions = await prisma.transaction.findMany({
        where: {
          userId,
          date: { gte: startDate, lte: endDate },
          category: { type: 'expense' },
        },
        include: { category: { select: { id: true, name: true, color: true } } },
      });

      // Aggregate by category
      const byCategory = new Map<string, { name: string; color: string; amount: number }>();
      let total = 0;

      for (const txn of transactions) {
        const amount = Number(txn.amount);
        total += amount;
        const existing = byCategory.get(txn.categoryId);
        if (existing) {
          existing.amount += amount;
        } else {
          byCategory.set(txn.categoryId, {
            name: txn.category.name,
            color: txn.category.color,
            amount,
          });
        }
      }

      // Fetch budgets for this month
      const budgets = await prisma.budget.findMany({
        where: { userId, month },
      });

      const budgetMap = new Map(budgets.map((b) => [b.categoryId, Number(b.limitAmount)]));

      const result = Array.from(byCategory.entries())
        .map(([categoryId, data]) => ({
          categoryId,
          categoryName: data.name,
          color: data.color,
          amount: data.amount,
          percentage: total > 0 ? Math.round((data.amount / total) * 100) : 0,
          ...(budgetMap.has(categoryId)
            ? {
                budgetLimit: budgetMap.get(categoryId),
                isOverBudget: data.amount > budgetMap.get(categoryId)!,
              }
            : {}),
        }))
        .sort((a, b) => b.amount - a.amount);

      return res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/dashboard/trend
dashboardRouter.get('/trend', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const now = new Date();

    // Build last 6 months
    const months: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      months.push(`${year}-${month}`);
    }

    const [sy, sm] = months[0].split('-').map(Number);
    const startDate = new Date(Date.UTC(sy, sm - 1, 1));
    const lastMonth = months[months.length - 1];
    const [ey, em] = lastMonth.split('-').map(Number);
    const endDate = new Date(Date.UTC(ey, em, 0, 23, 59, 59, 999));

    const transactions = await prisma.transaction.findMany({
      where: { userId, date: { gte: startDate, lte: endDate } },
      include: { category: { select: { type: true } } },
    });

    // Aggregate by month
    const aggregates = new Map<string, { income: number; expenses: number }>();
    for (const m of months) aggregates.set(m, { income: 0, expenses: 0 });

    for (const txn of transactions) {
      const d = txn.date;
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      const entry = aggregates.get(key);
      if (entry) {
        const amount = Number(txn.amount);
        if (txn.category.type === 'income') entry.income += amount;
        else entry.expenses += amount;
      }
    }

    const result = months.map((m) => ({
      month: m,
      income: aggregates.get(m)!.income,
      expenses: aggregates.get(m)!.expenses,
    }));

    return res.json(result);
  } catch (err) {
    next(err);
  }
});
