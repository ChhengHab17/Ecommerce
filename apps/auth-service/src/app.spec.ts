import request from 'supertest';

// Redis and Prisma connect to real servers, so replace them with stubs.
jest.mock('@packages/lib/redis', () => ({
  __esModule: true,
  default: { get: jest.fn(), set: jest.fn(), del: jest.fn(), ttl: jest.fn() },
}));
jest.mock('@packages/lib/prisma', () => ({
  __esModule: true,
  default: {},
}));

import app from './app';

describe('auth-service', () => {
  it('GET / returns the welcome message', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Welcome to auth-service!');
  });

  it('GET /api/loggedinUser without a token returns 401', async () => {
    const res = await request(app).get('/api/loggedinUser');
    expect(res.status).toBe(401);
  });

  it('POST /api/login with missing fields returns 400', async () => {
    const res = await request(app).post('/api/login').send({});
    expect(res.status).toBe(400);
  });

  it('seller routes are no longer available', async () => {
    const res = await request(app).post('/api/login-seller').send({});
    expect(res.status).toBe(404);
  });
});
