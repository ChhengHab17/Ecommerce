import { Request, Response, NextFunction } from 'express';
import prisma from '@packages/lib/prisma';
import { ValidationError } from '@packages/error-handler';
import { getProduct, reduceStock, StockItem } from '../services/productClient';

const isObjectId = (id: unknown): id is string =>
  typeof id === 'string' && /^[a-f\d]{24}$/i.test(id);

// Reads only productId and quantity from the browser. Any price it sends is ignored.
// The same product listed twice is merged into one line.
const parseItems = (body: unknown): StockItem[] => {
  const items = (body as { items?: unknown })?.items;
  if (!Array.isArray(items) || items.length === 0) {
    throw new ValidationError('Your cart is empty');
  }

  const merged = new Map<string, number>();
  for (const item of items) {
    const { productId, quantity } = item ?? {};
    if (!isObjectId(productId) || !Number.isInteger(quantity) || quantity < 1) {
      throw new ValidationError('items must be [{ productId, quantity }] with quantity of 1 or more');
    }
    merged.set(productId, (merged.get(productId) ?? 0) + quantity);
  }
  return [...merged].map(([productId, quantity]) => ({ productId, quantity }));
};

// POST /api/orders: checkout with a mock payment.
export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = parseItems(req.body);

    // Real names and prices from product-service.
    const products = await Promise.all(items.map((item) => getProduct(item.productId)));
    const lines = items.map((item, i) => {
      const product = products[i];
      if (product.stock < item.quantity) {
        throw new ValidationError(`Not enough stock for ${product.name}`);
      }
      return {
        productId: item.productId,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
      };
    });
    const total =
      Math.round(lines.reduce((sum, line) => sum + line.price * line.quantity, 0) * 100) / 100;

    // All-or-nothing in product-service: refuses if any item is short.
    await reduceStock(items);

    try {
      const order = await prisma.orders.create({
        data: {
          userId: req.authUser!.id,
          items: lines,
          total,
          status: 'PAID',
          paymentRef: `MOCK-${Date.now()}`,
        },
      });
      return res.status(201).json({ success: true, order });
    } catch (error) {
      // Stock is already taken but the order was not saved. Logged so it can be found and fixed.
      console.error(
        `error: order not saved after stock was reduced, userId=${req.authUser!.id} items=${JSON.stringify(items)}`,
        error,
      );
      throw error;
    }
  } catch (error) {
    return next(error);
  }
};

// GET /api/orders/me: the logged-in customer's own orders, newest first.
export const getMyOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await prisma.orders.findMany({
      where: { userId: req.authUser!.id },
      orderBy: { createdAt: 'desc' },
    });
    return res.status(200).json({ success: true, orders });
  } catch (error) {
    return next(error);
  }
};

// GET /api/orders: every order, for the admin Orders page.
export const getAllOrders = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await prisma.orders.findMany({ orderBy: { createdAt: 'desc' } });
    return res.status(200).json({ success: true, orders });
  } catch (error) {
    return next(error);
  }
};
