import { useQuery } from '@tanstack/react-query';
import axiosInstance from '../app/utils/axoisInstance';

export type OrderItem = {
  productId: string;
  name: string;
  price: number;
  quantity: number;
};

export type Order = {
  id: string;
  items: OrderItem[];
  total: number;
  status: string;
  paymentRef: string;
  createdAt: string;
};

const fetchMyOrders = async (): Promise<Order[]> => {
  const response = await axiosInstance.get('/order/api/orders/me');
  return response.data.orders ?? [];
};

// The logged-in customer's orders, newest first.
const useMyOrders = (enabled = true) =>
  useQuery({
    queryKey: ['my-orders'],
    queryFn: fetchMyOrders,
    enabled,
    retry: false,
  });

export default useMyOrders;
