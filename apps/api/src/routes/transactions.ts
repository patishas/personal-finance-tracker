import { Router, Request, Response, NextFunction } from 'express';
import { body, query, validationResult } from 'express-validator';
import { prisma } from '../db/client';
import { authMiddleware } from '../middleware/auth';

export const transactionsRouter = Router();

transactionsRouter.use(authMiddleware);

// POST /api/transactions
transactionsRouter.post(
  '/',
  [
    body('categoryId').notEmpty().withMessage('categoryId is required'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be a positive number'),
    body('date').isISO8601().withMessage('Date must be a valid ISO8601 date'),
    body('note').optional().isString(),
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
      const { categoryId, amount, date, note } = req.body;
      const userId = req.user!.userId;

      // Verify category is owned by user
      const category = await prisma.category.findFirst({
        where: { id: categoryId, userId },
      });
      if (!category) {
        return res.status(422).json({ error: 'Invalid category' });
      }

      const transaction = await prisma.transaction.create({
        data: {
          userId,
          categoryId,
          amount,
          date: new Date(date),
          note: note || null,
        },
        include: { category: { select: { name: true, color: true, type: true } } },
      });

      return res.status(201).json({
        ...transaction,
        amount: Number(transaction.amount),
        type: transaction.category.type,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/transactions
transactionsRouter.get(
  '/',
  [
    query('cursor').optional().isString(),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('from').optional().isISO8601(),
    query('to').optional().isISO8601(),
    query('categoryId').optional().isString(),
    query('type').optional().isIn(['income', 'expense']),
  ],
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const limit = Math.min(parseInt(req.query.limit as string) || 25, 100);
      const cursor = req.query.cursor as string | undefined;
      const { from, to, categoryId, type } = req.query as Record<string, string>;

      const where: any = { userId };

      if (from || to) {
        where.date = {};
        if (from) where.date.gte = new Date(from);
        if (to) where.date.lte = new Date(to);
      }

      if (categoryId) where.categoryId = categoryId;

      if (type) {
        // Filter by category type
        where.category = { type };
      }

      const transactions = await prisma.transaction.findMany({
        where,
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        include: { category: { select: { name: true, color: true, type: true } } },
      });

      const hasMore = transactions.length > limit;
      const data = hasMore ? transactions.slice(0, limit) : transactions;

      return res.json({
        data: data.map((t) => ({
          ...t,
          amount: Number(t.amount),
          type: t.category.type,
        })),
        nextCursor: hasMore ? data[data.length - 1].id : null,
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/transactions/:id
transactionsRouter.patch(
  '/:id',
  [
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be a positive number'),
    body('date').optional().isISO8601(),
    body('note').optional().isString(),
    body('categoryId').optional().isString(),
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
      const existing = await prisma.transaction.findFirst({
        where: { id: req.params.id, userId },
      });

      if (!existing) {
        return res.status(404).json({ error: 'Transaction not found' });
      }

      const { amount, date, note, categoryId } = req.body;
      const updateData: any = {};

      if (amount !== undefined) updateData.amount = amount;
      if (date !== undefined) updateData.date = new Date(date);
      if (note !== undefined) updateData.note = note;
      if (categoryId !== undefined) {
        const category = await prisma.category.findFirst({ where: { id: categoryId, userId } });
        if (!category) return res.status(422).json({ error: 'Invalid category' });
        updateData.categoryId = categoryId;
      }

      const transaction = await prisma.transaction.update({
        where: { id: req.params.id },
        data: updateData,
        include: { category: { select: { name: true, color: true, type: true } } },
      });

      return res.json({
        ...transaction,
        amount: Number(transaction.amount),
        type: transaction.category.type,
      });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/transactions/:id
transactionsRouter.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const existing = await prisma.transaction.findFirst({
      where: { id: req.params.id, userId },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    await prisma.transaction.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
});
