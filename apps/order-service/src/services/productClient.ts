import axios from 'axios';
import { NotFoundError, ValidationError } from '@packages/error-handler';

// The fields order-service needs from a product-service product.
export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
}

export interface StockItem {
  productId: string;
  quantity: number;
}

const productUrl = () => `${process.env.PRODUCT_SERVICE_URL}/api/products`;

// Current product data from product-service. Prices always come from here,
// never from the browser.
export const getProduct = async (productId: string): Promise<Product> => {
  try {
    const response = await axios.get(`${productUrl()}/${productId}`);
    return response.data.product;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      throw new NotFoundError(`Product ${productId} not found`);
    }
    throw error;
  }
};

// Takes the stock for every item, or none of them if one is short.
export const reduceStock = async (items: StockItem[]): Promise<void> => {
  try {
    await axios.post(
      `${productUrl()}/reduce-stock`,
      { items },
      { headers: { 'x-internal-api-key': process.env.INTERNAL_API_KEY ?? '' } },
    );
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 400) {
      throw new ValidationError(error.response.data?.message ?? 'Not enough stock');
    }
    throw error;
  }
};
