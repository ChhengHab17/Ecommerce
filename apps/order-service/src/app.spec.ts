import request from 'supertest';
import axios from 'axios';
import prisma from '@packages/lib/prisma';
import { getProduct, reduceStock } from './services/productClient';
import app from './app';

// auth-service is reached through axios.get; isAxiosError stays real.
jest.mock('axios', () => {
  const actual = jest.requireActual('axios');
  return { __esModule: true, default: { ...actual.default, get: jest.fn() } };
});
jest.mock('./services/productClient', () => ({
  getProduct: jest.fn(),
  reduceStock: jest.fn(),
}));
jest.mock('@packages/lib/prisma', () => ({
  __esModule: true,
  default: { orders: { create: jest.fn(), findMany: jest.fn() } },
}));

const mockedGet = axios.get as jest.Mock;
const mockedGetProduct = getProduct as jest.Mock;
const mockedReduceStock = reduceStock as jest.Mock;
const orders = prisma.orders as unknown as Record<string, jest.Mock>;

const USER_ID = '64b000000000000000000001';
const SHIRT = { id: '64a000000000000000000001', name: 'Shirt', price: 12.5, stock: 5 };
const MUG = { id: '64a000000000000000000002', name: 'Mug', price: 3.1, stock: 1 };
const AUTH = { Authorization: 'Bearer token' };

const loggedInAs = (role: 'user' | 'admin') =>
  mockedGet.mockResolvedValueOnce({
    data: { data: { user: { id: USER_ID, email: 'a@example.test', name: 'A', role } } },
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockedGetProduct.mockImplementation(async (id: string) =>
    [SHIRT, MUG].find((p) => p.id === id),
  );
  mockedReduceStock.mockResolvedValue(undefined);
  orders.create.mockImplementation(async ({ data }) => ({ id: 'order1', ...data }));
});

describe('order-service', () => {
  it('GET / answers the health check', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
  });

  describe('POST /api/orders', () => {
    it('returns 401 without a token', async () => {
      const res = await request(app)
        .post('/api/orders')
        .send({ items: [{ productId: SHIRT.id, quantity: 1 }] });
      expect(res.status).toBe(401);
      expect(mockedGet).not.toHaveBeenCalled();
      expect(orders.create).not.toHaveBeenCalled();
    });

    it('calculates the total on the server and ignores the browser price', async () => {
      loggedInAs('user');
      const res = await request(app)
        .post('/api/orders')
        .set(AUTH)
        .send({
          items: [
            { productId: SHIRT.id, quantity: 1, price: 0.01 },
            { productId: SHIRT.id, quantity: 1 },
            { productId: MUG.id, quantity: 1 },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.order.total).toBe(28.1); // 12.5 * 2 + 3.1
      expect(res.body.order.status).toBe('PAID');
      expect(res.body.order.paymentRef).toMatch(/^MOCK-\d+$/);
      expect(res.body.order.userId).toBe(USER_ID);
      expect(res.body.order.items).toEqual([
        { productId: SHIRT.id, name: 'Shirt', price: 12.5, quantity: 2 },
        { productId: MUG.id, name: 'Mug', price: 3.1, quantity: 1 },
      ]);
      expect(mockedReduceStock).toHaveBeenCalledWith([
        { productId: SHIRT.id, quantity: 2 },
        { productId: MUG.id, quantity: 1 },
      ]);
    });

    it('refuses more than the stock and saves nothing', async () => {
      loggedInAs('user');
      const res = await request(app)
        .post('/api/orders')
        .set(AUTH)
        .send({ items: [{ productId: MUG.id, quantity: 2 }] });
      expect(res.status).toBe(400);
      expect(mockedReduceStock).not.toHaveBeenCalled();
      expect(orders.create).not.toHaveBeenCalled();
    });

    it('returns 400 for an empty cart', async () => {
      loggedInAs('user');
      const res = await request(app).post('/api/orders').set(AUTH).send({ items: [] });
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/orders/me', () => {
    it("returns only the customer's own orders", async () => {
      loggedInAs('user');
      orders.findMany.mockResolvedValueOnce([]);
      const res = await request(app).get('/api/orders/me').set(AUTH);
      expect(res.status).toBe(200);
      expect(orders.findMany).toHaveBeenCalledWith({
        where: { userId: USER_ID },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('GET /api/orders', () => {
    it('returns 403 for a customer', async () => {
      loggedInAs('user');
      const res = await request(app).get('/api/orders').set(AUTH);
      expect(res.status).toBe(403);
      expect(orders.findMany).not.toHaveBeenCalled();
    });

    it('returns all orders for the admin', async () => {
      loggedInAs('admin');
      orders.findMany.mockResolvedValueOnce([{ id: 'order1' }]);
      const res = await request(app).get('/api/orders').set(AUTH);
      expect(res.status).toBe(200);
      expect(res.body.orders).toHaveLength(1);
    });
  });
});
