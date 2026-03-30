import { Router, Request, Response, NextFunction } from 'express';
import { body, validationResult } from 'express-validator';
import { prisma } from '../db/client';
import { authMiddleware } from '../middleware/auth';

export const categoriesRouter = Router();

categoriesRouter.use(authMiddleware);

// GET /api/categories
categoriesRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const categories = await prisma.category.findMany({
      where: {
        userId: req.user!.userId,
        archivedAt: null,
      },
      orderBy: { createdAt: 'asc' },
    });
    return res.json(categories);
  } catch (err) {
    next(err);
  }
});

// POST /api/categories
categoriesRouter.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
    body('color').matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Color must be a valid hex color'),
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
      const { name, type, color } = req.body;
      const category = await prisma.category.create({
        data: {
          userId: req.user!.userId,
          name,
          type,
          color,
        },
      });
      return res.status(201).json(category);
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/categories/:id — soft delete
categoriesRouter.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const category = await prisma.category.findFirst({
      where: { id: req.params.id, userId: req.user!.userId, archivedAt: null },
    });

    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    await prisma.category.update({
      where: { id: req.params.id },
      data: { archivedAt: new Date() },
    });

    return res.status(204).send();
  } catch (err) {
    next(err);
  }
});
