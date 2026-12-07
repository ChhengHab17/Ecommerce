import request from 'supertest';
import axios from 'axios';
import prisma from '@packages/lib/prisma';
import app from './app';

jest.mock('axios');
jest.mock('@packages/lib/imageKit', () => ({ imagekit: {} }));
jest.mock('@packages/lib/prisma', () => {
  const products = {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    delete: jest.fn(),
    updateMany: jest.fn(),
  };
  return {
    __esModule: true,
    default: {
      products,
      $transaction: jest.fn((fn: (tx: unknown) => unknown) => fn({ products })),
    },
  };
});

const mockedAxios = axios as jest.Mocked<typeof axios>;
const products = prisma.products as unknown as Record<string, jest.Mock>;
const PRODUCT_ID = '507f1f77bcf86cd799439011';

const asRole = (role: string) =>
  mockedAxios.get.mockResolvedValueOnce({ data: { data: { user: { role } } } });

beforeEach(() => {
  jest.clearAllMocks();
  process.env.INTERNAL_API_KEY = 'test-key';
});

describe('product-service', () => {
  it('GET / answers the health check', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
  });

  describe('POST /api/products', () => {
    const body = {
      title: 'Mug',
      description: 'A mug',
      category: 'Home',
      regular_price: '12',
      stock: 5,
      images: [{ file_url: 'https://x/mug.jpg', fileId: 'f1' }, null],
    };

    it('returns 401 without a token', async () => {
      const res = await request(app).post('/api/products').send(body);
      expect(res.status).toBe(401);
      expect(mockedAxios.get).not.toHaveBeenCalled();
    });

    it('returns 403 for a customer', async () => {
      asRole('user');
      const res = await request(app)
        .post('/api/products')
        .set('Cookie', 'access_token=abc')
        .send(body);
      expect(res.status).toBe(403);
    });

    it('creates the product for the admin, dropping null images', async () => {
      asRole('admin');
      products.create.mockImplementation(({ data }) => Promise.resolve({ id: PRODUCT_ID, ...data }));
      const res = await request(app)
        .post('/api/products')
        .set('Cookie', 'access_token=abc')
        .send(body);
      expect(res.status).toBe(201);
      expect(products.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: 'Mug',
          price: 12,
          stock: 5,
          images: [{ file_url: 'https://x/mug.jpg', fileId: 'f1' }],
        }),
      });
    });

    it('rejects a product without a price', async () => {
      asRole('admin');
      const res = await request(app)
        .post('/api/products')
        .set('Cookie', 'access_token=abc')
        .send({ ...body, regular_price: '' });
      expect(res.status).toBe(400);
      expect(products.create).not.toHaveBeenCalled();
    });
  });

  it('GET /api/products/:id returns 404 for a malformed id', async () => {
    const res = await request(app).get('/api/products/not-an-id');
    expect(res.status).toBe(404);
    expect(products.findUnique).not.toHaveBeenCalled();
  });

  describe('POST /api/products/reduce-stock', () => {
    const items = [{ productId: PRODUCT_ID, quantity: 2 }];

    it('returns 401 with a wrong internal key', async () => {
      const res = await request(app)
        .post('/api/products/reduce-stock')
        .set('x-internal-api-key', 'wrong')
        .send({ items });
      expect(res.status).toBe(401);
      expect(products.updateMany).not.toHaveBeenCalled();
    });

    it('refuses when there is not enough stock', async () => {
      products.updateMany.mockResolvedValue({ count: 0 });
      const res = await request(app)
        .post('/api/products/reduce-stock')
        .set('x-internal-api-key', 'test-key')
        .send({ items });
      expect(res.status).toBe(400);
    });

    it('reduces stock only where enough is left', async () => {
      products.updateMany.mockResolvedValue({ count: 1 });
      const res = await request(app)
        .post('/api/products/reduce-stock')
        .set('x-internal-api-key', 'test-key')
        .send({ items });
      expect(res.status).toBe(200);
      expect(products.updateMany).toHaveBeenCalledWith({
        where: { id: PRODUCT_ID, stock: { gte: 2 } },
        data: { stock: { decrement: 2 } },
      });
    });
  });
});
