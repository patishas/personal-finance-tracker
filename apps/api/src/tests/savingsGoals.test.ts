import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

const app = createApp();

async function setup() {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email: `goals-${Date.now()}@example.com`, password: 'password123' });
  const cookies = (res.headers['set-cookie'] as string[]).join('; ');
  return { cookies };
}

describe('POST /api/savings-goals', () => {
  it('creates a goal with 0% progress', async () => {
    const { cookies } = await setup();
    const res = await request(app)
      .post('/api/savings-goals')
      .set('Cookie', cookies)
      .send({ name: 'Emergency Fund', targetAmount: 5000, deadline: '2025-12-31' });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Emergency Fund');
    expect(res.body.progressPercent).toBe(0);
    expect(res.body.isComplete).toBe(false);
  });

  it('returns 422 for missing targetAmount', async () => {
    const { cookies } = await setup();
    const res = await request(app)
      .post('/api/savings-goals')
      .set('Cookie', cookies)
      .send({ name: 'No Amount' });

    expect(res.status).toBe(422);
  });

  it('returns 422 for negative targetAmount', async () => {
    const { cookies } = await setup();
    const res = await request(app)
      .post('/api/savings-goals')
      .set('Cookie', cookies)
      .send({ name: 'Negative', targetAmount: -100 });

    expect(res.status).toBe(422);
  });
});

describe('GET /api/savings-goals', () => {
  it('returns goals ordered by deadline (nulls last)', async () => {
    const { cookies } = await setup();
    await request(app)
      .post('/api/savings-goals')
      .set('Cookie', cookies)
      .send({ name: 'No Deadline', targetAmount: 1000 });
    await request(app)
      .post('/api/savings-goals')
      .set('Cookie', cookies)
      .send({ name: 'Near Deadline', targetAmount: 500, deadline: '2025-06-01' });
    await request(app)
      .post('/api/savings-goals')
      .set('Cookie', cookies)
      .send({ name: 'Far Deadline', targetAmount: 2000, deadline: '2026-01-01' });

    const res = await request(app).get('/api/savings-goals').set('Cookie', cookies);
    expect(res.status).toBe(200);
    expect(res.body[0].name).toBe('Near Deadline');
    expect(res.body[1].name).toBe('Far Deadline');
    expect(res.body[2].name).toBe('No Deadline');
  });

  it('computes progress percent', async () => {
    const { cookies } = await setup();
    await request(app)
      .post('/api/savings-goals')
      .set('Cookie', cookies)
      .send({ name: 'Partial', targetAmount: 5000, currentAmount: 2500 });

    const res = await request(app).get('/api/savings-goals').set('Cookie', cookies);
    expect(res.body[0].progressPercent).toBe(50);
  });
});

describe('PATCH /api/savings-goals/:id', () => {
  it('updates currentAmount and recomputes progress', async () => {
    const { cookies } = await setup();
    const createRes = await request(app)
      .post('/api/savings-goals')
      .set('Cookie', cookies)
      .send({ name: 'Vacation', targetAmount: 2000 });

    const res = await request(app)
      .patch(`/api/savings-goals/${createRes.body.id}`)
      .set('Cookie', cookies)
      .send({ currentAmount: 2000 });

    expect(res.status).toBe(200);
    expect(res.body.progressPercent).toBe(100);
    expect(res.body.isComplete).toBe(true);
  });

  it('returns 422 for negative currentAmount', async () => {
    const { cookies } = await setup();
    const createRes = await request(app)
      .post('/api/savings-goals')
      .set('Cookie', cookies)
      .send({ name: 'Test', targetAmount: 1000 });

    const res = await request(app)
      .patch(`/api/savings-goals/${createRes.body.id}`)
      .set('Cookie', cookies)
      .send({ currentAmount: -50 });

    expect(res.status).toBe(422);
  });

  it('caps progressPercent at 100 when exceeded', async () => {
    const { cookies } = await setup();
    const createRes = await request(app)
      .post('/api/savings-goals')
      .set('Cookie', cookies)
      .send({ name: 'Exceeded', targetAmount: 1000 });

    const res = await request(app)
      .patch(`/api/savings-goals/${createRes.body.id}`)
      .set('Cookie', cookies)
      .send({ currentAmount: 1500 });

    expect(res.body.progressPercent).toBe(100);
    expect(res.body.isComplete).toBe(true);
  });
});

describe('DELETE /api/savings-goals/:id', () => {
  it('permanently deletes a goal', async () => {
    const { cookies } = await setup();
    const createRes = await request(app)
      .post('/api/savings-goals')
      .set('Cookie', cookies)
      .send({ name: 'To Delete', targetAmount: 500 });

    const deleteRes = await request(app)
      .delete(`/api/savings-goals/${createRes.body.id}`)
      .set('Cookie', cookies);

    expect(deleteRes.status).toBe(204);

    const listRes = await request(app).get('/api/savings-goals').set('Cookie', cookies);
    expect(listRes.body).toHaveLength(0);
  });
});
