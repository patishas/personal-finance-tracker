import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

const app = createApp();

async function setup() {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email: `dash-${Date.now()}@example.com`, password: 'password123' });
  const cookies = (res.headers['set-cookie'] as string[]).join('; ');

  const catsRes = await request(app).get('/api/categories').set('Cookie', cookies);
  const salaryCat = catsRes.body.find((c: any) => c.name === 'Salary');
  const grocCat = catsRes.body.find((c: any) => c.name === 'Groceries');

  return { cookies, salaryCat, grocCat };
}

describe('GET /api/dashboard/summary', () => {
  it('returns zeros when no transactions', async () => {
    const { cookies } = await setup();
    const res = await request(app)
      .get('/api/dashboard/summary?month=2025-03')
      .set('Cookie', cookies);

    expect(res.status).toBe(200);
    expect(res.body.totalIncome).toBe(0);
    expect(res.body.totalExpenses).toBe(0);
    expect(res.body.netBalance).toBe(0);
    expect(res.body.savingsGoals).toEqual([]);
  });

  it('aggregates income and expenses correctly', async () => {
    const { cookies, salaryCat, grocCat } = await setup();
    await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: salaryCat.id, amount: 3000, date: '2025-03-01' });
    await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, amount: 500, date: '2025-03-15' });

    const res = await request(app)
      .get('/api/dashboard/summary?month=2025-03')
      .set('Cookie', cookies);

    expect(res.body.totalIncome).toBe(3000);
    expect(res.body.totalExpenses).toBe(500);
    expect(res.body.netBalance).toBe(2500);
  });

  it('includes savings goals in summary', async () => {
    const { cookies } = await setup();
    await request(app)
      .post('/api/savings-goals')
      .set('Cookie', cookies)
      .send({ name: 'Vacation', targetAmount: 1000, currentAmount: 500 });

    const res = await request(app)
      .get('/api/dashboard/summary?month=2025-03')
      .set('Cookie', cookies);

    expect(res.body.savingsGoals).toHaveLength(1);
    expect(res.body.savingsGoals[0].name).toBe('Vacation');
    expect(res.body.savingsGoals[0].progressPercent).toBe(50);
  });
});

describe('GET /api/dashboard/spending-by-category', () => {
  it('returns empty array with no expenses', async () => {
    const { cookies } = await setup();
    const res = await request(app)
      .get('/api/dashboard/spending-by-category?month=2025-03')
      .set('Cookie', cookies);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('groups expenses by category with percentages', async () => {
    const { cookies, grocCat } = await setup();
    const catsRes = await request(app).get('/api/categories').set('Cookie', cookies);
    const transportCat = catsRes.body.find((c: any) => c.name === 'Transport');

    await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, amount: 300, date: '2025-03-10' });
    await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: transportCat.id, amount: 100, date: '2025-03-15' });

    const res = await request(app)
      .get('/api/dashboard/spending-by-category?month=2025-03')
      .set('Cookie', cookies);

    expect(res.body).toHaveLength(2);
    expect(res.body[0].amount).toBe(300); // Sorted by amount desc
    expect(res.body[0].percentage).toBe(75);
    expect(res.body[1].percentage).toBe(25);
  });

  it('includes budget overlap fields when budget exists', async () => {
    const { cookies, grocCat } = await setup();
    await request(app)
      .post('/api/budgets')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, month: '2025-03', limitAmount: 200 });
    await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, amount: 300, date: '2025-03-10' });

    const res = await request(app)
      .get('/api/dashboard/spending-by-category?month=2025-03')
      .set('Cookie', cookies);

    expect(res.body[0].budgetLimit).toBe(200);
    expect(res.body[0].isOverBudget).toBe(true);
  });
});

describe('GET /api/dashboard/trend', () => {
  it('returns 6 months of data with zeros for empty months', async () => {
    const { cookies } = await setup();
    const res = await request(app).get('/api/dashboard/trend').set('Cookie', cookies);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(6);
    expect(res.body[0]).toHaveProperty('month');
    expect(res.body[0]).toHaveProperty('income');
    expect(res.body[0]).toHaveProperty('expenses');
    // All zeros since no transactions
    expect(res.body.every((d: any) => d.income === 0 && d.expenses === 0)).toBe(true);
  });

  it('includes current month income/expenses', async () => {
    const { cookies, salaryCat, grocCat } = await setup();
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-15`;

    await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: salaryCat.id, amount: 5000, date: dateStr });
    await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, amount: 200, date: dateStr });

    const res = await request(app).get('/api/dashboard/trend').set('Cookie', cookies);
    const currentMonth = res.body[res.body.length - 1];

    expect(currentMonth.income).toBe(5000);
    expect(currentMonth.expenses).toBe(200);
  });
});
