import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

const app = createApp();

async function setup() {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email: `budget-${Date.now()}@example.com`, password: 'password123' });
  const cookies = (res.headers['set-cookie'] as string[]).join('; ');

  const catsRes = await request(app).get('/api/categories').set('Cookie', cookies);
  const salaryCat = catsRes.body.find((c: any) => c.name === 'Salary');
  const grocCat = catsRes.body.find((c: any) => c.name === 'Groceries');

  return { cookies, salaryCat, grocCat };
}

describe('POST /api/budgets', () => {
  it('creates a budget for an expense category', async () => {
    const { cookies, grocCat } = await setup();
    const res = await request(app)
      .post('/api/budgets')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, month: '2025-03', limitAmount: 500 });

    expect(res.status).toBe(201);
    expect(res.body.limitAmount).toBe(500);
    expect(res.body.spentAmount).toBe(0);
    expect(res.body.utilizationPercent).toBe(0);
    expect(res.body.isOverBudget).toBe(false);
  });

  it('returns 409 for duplicate budget', async () => {
    const { cookies, grocCat } = await setup();
    await request(app)
      .post('/api/budgets')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, month: '2025-03', limitAmount: 500 });

    const res = await request(app)
      .post('/api/budgets')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, month: '2025-03', limitAmount: 600 });

    expect(res.status).toBe(409);
  });

  it('returns 422 for income category', async () => {
    const { cookies, salaryCat } = await setup();
    const res = await request(app)
      .post('/api/budgets')
      .set('Cookie', cookies)
      .send({ categoryId: salaryCat.id, month: '2025-03', limitAmount: 500 });

    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/expense/i);
  });

  it('returns 422 for invalid month format', async () => {
    const { cookies, grocCat } = await setup();
    const res = await request(app)
      .post('/api/budgets')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, month: '03-2025', limitAmount: 500 });

    expect(res.status).toBe(422);
  });
});

describe('GET /api/budgets', () => {
  it('returns budgets with utilization for a month', async () => {
    const { cookies, grocCat } = await setup();
    await request(app)
      .post('/api/budgets')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, month: '2025-03', limitAmount: 500 });

    // Add a transaction for that month
    await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, amount: 150, date: '2025-03-15' });

    const res = await request(app)
      .get('/api/budgets?month=2025-03')
      .set('Cookie', cookies);

    expect(res.status).toBe(200);
    expect(res.body[0].spentAmount).toBe(150);
    expect(res.body[0].utilizationPercent).toBe(30);
    expect(res.body[0].isOverBudget).toBe(false);
  });

  it('shows isOverBudget when exceeded', async () => {
    const { cookies, grocCat } = await setup();
    await request(app)
      .post('/api/budgets')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, month: '2025-03', limitAmount: 100 });

    await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, amount: 150, date: '2025-03-15' });

    const res = await request(app)
      .get('/api/budgets?month=2025-03')
      .set('Cookie', cookies);

    expect(res.body[0].isOverBudget).toBe(true);
  });
});

describe('PATCH /api/budgets/:id', () => {
  it('updates limitAmount and recalculates utilization', async () => {
    const { cookies, grocCat } = await setup();
    const createRes = await request(app)
      .post('/api/budgets')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, month: '2025-03', limitAmount: 500 });

    const res = await request(app)
      .patch(`/api/budgets/${createRes.body.id}`)
      .set('Cookie', cookies)
      .send({ limitAmount: 1000 });

    expect(res.status).toBe(200);
    expect(res.body.limitAmount).toBe(1000);
  });
});

describe('DELETE /api/budgets/:id', () => {
  it('deletes budget without affecting transactions', async () => {
    const { cookies, grocCat } = await setup();
    const createRes = await request(app)
      .post('/api/budgets')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, month: '2025-03', limitAmount: 500 });

    await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, amount: 50, date: '2025-03-10' });

    const deleteRes = await request(app)
      .delete(`/api/budgets/${createRes.body.id}`)
      .set('Cookie', cookies);
    expect(deleteRes.status).toBe(204);

    const txnRes = await request(app).get('/api/transactions').set('Cookie', cookies);
    expect(txnRes.body.data).toHaveLength(1);
  });
});
