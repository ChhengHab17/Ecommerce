import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  deleteProductImage,
  getCategories,
  getProduct,
  getProducts,
  reduceStock,
  uploadProductImage,
} from '../controllers/product.controller';
import requireAdmin from '../middleware/requireAdmin';
import requireInternalKey from '../middleware/requireInternalKey';

const router: Router = Router();

router.get('/getCategories', getCategories);

router.get('/products', getProducts);
// Declared before /products/:id so "reduce-stock" is never read as an id.
router.post('/products/reduce-stock', requireInternalKey, reduceStock);
router.get('/products/:id', getProduct);
router.post('/products', requireAdmin, createProduct);
router.delete('/products/:id', requireAdmin, deleteProduct);

router.post('/upload-product-image', requireAdmin, uploadProductImage);
router.delete('/delete-product-image', requireAdmin, deleteProductImage);

// Discount-code routes removed (seller feature, out of scope); controllers kept.

export default router;
