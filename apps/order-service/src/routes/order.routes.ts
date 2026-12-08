import { Router } from 'express';
import { createOrder, getAllOrders, getMyOrders } from '../controllers/order.controller';
import requireAdmin from '../middleware/requireAdmin';
import requireUser from '../middleware/requireUser';

const router: Router = Router();

router.post('/orders', requireUser, createOrder);
router.get('/orders/me', requireUser, getMyOrders);
router.get('/orders', requireUser, requireAdmin, getAllOrders);

export default router;
