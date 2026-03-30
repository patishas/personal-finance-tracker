import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

const app = createApp();

async function registerAndGetCookies(email = 'cat@example.com') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, password: 'password123' });
  return (res.headers['set-cookie'] as string[]).join('; ');
}

describe('GET /api/categories', () => {
  it('returns default categories after registration', async () => {
    const cookies = await registerAndGetCookies();
    const res = await request(app).get('/api/categories').set('Cookie', cookies);
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0]).toHaveProperty('name');
    expect(res.body[0]).toHaveProperty('type');
  });

  it('returns 401 without auth', async () => {
    const res = await request(app).get('/api/categories');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/categories', () => {
  it('creates a custom category', async () => {
    const cookies = await registerAndGetCookies('cat2@example.com');
    const res = await request(app)
      .post('/api/categories')
      .set('Cookie', cookies)
      .send({ name: 'Dining Out', type: 'expense', color: '#ff5722' });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Dining Out');
    expect(res.body.type).toBe('expense');
  });

  it('returns 422 for missing fields', async () => {
    const cookies = await registerAndGetCookies('cat3@example.com');
    const res = await request(app)
      .post('/api/categories')
      .set('Cookie', cookies)
      .send({ name: 'Test' });

    expect(res.status).toBe(422);
  });
});

describe('DELETE /api/categories/:id (soft delete)', () => {
  it('soft-deletes a category', async () => {
    const cookies = await registerAndGetCookies('cat4@example.com');
    const createRes = await request(app)
      .post('/api/categories')
      .set('Cookie', cookies)
      .send({ name: 'To Delete', type: 'expense', color: '#000000' });

    const id = createRes.body.id;
    const deleteRes = await request(app)
      .delete(`/api/categories/${id}`)
      .set('Cookie', cookies);

    expect(deleteRes.status).toBe(204);

    // Should not appear in list after soft delete
    const listRes = await request(app).get('/api/categories').set('Cookie', cookies);
    const names = listRes.body.map((c: any) => c.name);
    expect(names).not.toContain('To Delete');
  });

  it('returns 404 for non-owned category', async () => {
    const cookies = await registerAndGetCookies('cat5@example.com');
    const res = await request(app)
      .delete('/api/categories/nonexistent-id')
      .set('Cookie', cookies);
    expect(res.status).toBe(404);
  });
});
