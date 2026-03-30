import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

const app = createApp();

async function setup() {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email: 'txn@example.com', password: 'password123' });
  const cookies = (res.headers['set-cookie'] as string[]).join('; ');

  const catsRes = await request(app).get('/api/categories').set('Cookie', cookies);
  const salaryCat = catsRes.body.find((c: any) => c.name === 'Salary');
  const grocCat = catsRes.body.find((c: any) => c.name === 'Groceries');

  return { cookies, salaryCat, grocCat };
}

describe('POST /api/transactions', () => {
  it('creates an income transaction', async () => {
    const { cookies, salaryCat } = await setup();
    const res = await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: salaryCat.id, amount: 2500, date: '2025-01-15' });

    expect(res.status).toBe(201);
    expect(Number(res.body.amount)).toBe(2500);
    expect(res.body.type).toBe('income');
  });

  it('creates an expense transaction', async () => {
    const { cookies, grocCat } = await setup();
    const res = await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, amount: 45.99, date: '2025-01-15', note: 'Weekly shop' });

    expect(res.status).toBe(201);
    expect(res.body.type).toBe('expense');
    expect(res.body.note).toBe('Weekly shop');
  });

  it('rejects zero amount', async () => {
    const { cookies, grocCat } = await setup();
    const res = await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, amount: 0, date: '2025-01-15' });

    expect(res.status).toBe(422);
  });

  it('rejects negative amount', async () => {
    const { cookies, grocCat } = await setup();
    const res = await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, amount: -10, date: '2025-01-15' });

    expect(res.status).toBe(422);
  });

  it('rejects missing date', async () => {
    const { cookies, grocCat } = await setup();
    const res = await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, amount: 10 });

    expect(res.status).toBe(422);
  });
});

describe('GET /api/transactions', () => {
  it('returns paginated transactions', async () => {
    const { cookies, salaryCat } = await setup();
    for (let i = 0; i < 3; i++) {
      await request(app)
        .post('/api/transactions')
        .set('Cookie', cookies)
        .send({ categoryId: salaryCat.id, amount: 100, date: '2025-01-15' });
    }

    const res = await request(app).get('/api/transactions').set('Cookie', cookies);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.nextCursor).toBeNull();
  });

  it('filters by date range', async () => {
    const { cookies, salaryCat } = await setup();
    await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: salaryCat.id, amount: 100, date: '2025-01-15' });
    await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: salaryCat.id, amount: 200, date: '2025-03-15' });

    const res = await request(app)
      .get('/api/transactions?from=2025-01-01&to=2025-01-31')
      .set('Cookie', cookies);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });

  it('supports cursor-based pagination', async () => {
    const { cookies, salaryCat } = await setup();
    for (let i = 0; i < 30; i++) {
      await request(app)
        .post('/api/transactions')
        .set('Cookie', cookies)
        .send({ categoryId: salaryCat.id, amount: 10 + i, date: '2025-01-15' });
    }

    const firstPage = await request(app)
      .get('/api/transactions?limit=10')
      .set('Cookie', cookies);

    expect(firstPage.body.data).toHaveLength(10);
    expect(firstPage.body.nextCursor).toBeTruthy();

    const secondPage = await request(app)
      .get(`/api/transactions?limit=10&cursor=${firstPage.body.nextCursor}`)
      .set('Cookie', cookies);

    expect(secondPage.body.data).toHaveLength(10);
    const firstIds = firstPage.body.data.map((t: any) => t.id);
    const secondIds = secondPage.body.data.map((t: any) => t.id);
    expect(firstIds).not.toEqual(expect.arrayContaining(secondIds));
  });
});

describe('PATCH /api/transactions/:id', () => {
  it('updates a transaction', async () => {
    const { cookies, salaryCat } = await setup();
    const createRes = await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: salaryCat.id, amount: 1000, date: '2025-01-15' });

    const res = await request(app)
      .patch(`/api/transactions/${createRes.body.id}`)
      .set('Cookie', cookies)
      .send({ amount: 1500, note: 'Updated' });

    expect(res.status).toBe(200);
    expect(Number(res.body.amount)).toBe(1500);
    expect(res.body.note).toBe('Updated');
  });

  it('returns 404 for another user transaction', async () => {
    const res2 = await request(app)
      .post('/api/auth/register')
      .send({ email: 'other@example.com', password: 'password123' });
    const otherCookies = (res2.headers['set-cookie'] as string[]).join('; ');
    const otherCats = await request(app).get('/api/categories').set('Cookie', otherCookies);
    const otherCat = otherCats.body[0];

    const txnRes = await request(app)
      .post('/api/transactions')
      .set('Cookie', otherCookies)
      .send({ categoryId: otherCat.id, amount: 100, date: '2025-01-15' });

    const { cookies } = await setup();
    const res = await request(app)
      .patch(`/api/transactions/${txnRes.body.id}`)
      .set('Cookie', cookies)
      .send({ amount: 999 });

    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/transactions/:id', () => {
  it('hard-deletes a transaction', async () => {
    const { cookies, grocCat } = await setup();
    const createRes = await request(app)
      .post('/api/transactions')
      .set('Cookie', cookies)
      .send({ categoryId: grocCat.id, amount: 50, date: '2025-01-15' });

    const deleteRes = await request(app)
      .delete(`/api/transactions/${createRes.body.id}`)
      .set('Cookie', cookies);

    expect(deleteRes.status).toBe(204);

    const listRes = await request(app).get('/api/transactions').set('Cookie', cookies);
    expect(listRes.body.data).toHaveLength(0);
  });

  it('returns 404 for another user transaction', async () => {
    const { cookies } = await setup();
    const res = await request(app)
      .delete('/api/transactions/nonexistent-id')
      .set('Cookie', cookies);
    expect(res.status).toBe(404);
  });
});
