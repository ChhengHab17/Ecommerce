'use client';
import { ChevronRight } from 'lucide-react';
import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import axiosInstance from 'apps/admin-ui/src/utils/axoisInstance';

// Shape of order-service's orders model (see the team task plan).
type Order = {
  id: string;
  userId: string;
  items: { productId: string; name: string; price: number; quantity: number }[];
  total: number;
  status: string;
  paymentRef: string;
  createdAt: string;
};

const Orders = () => {
  const { data: orders = [], isLoading, isError } = useQuery<Order[]>({
    queryKey: ['orders'],
    queryFn: async () => {
      const response = await axiosInstance.get('/order/api/orders');
      return response.data?.orders || [];
    },
    retry: 1,
  });

  return (
    <div className="w-full min-h-screen p-8">
      <h1 className="text-2xl text-white font-semibold mb-8">Orders</h1>
      <div className="flex items-center text-white">
        <Link href="/dashboard" className="text-[#80Deea] cursor-pointer">
          Dashboard
        </Link>
        <ChevronRight size={20} className="opacity-[0.8]" />
        <span>Orders</span>
      </div>
      <div className="mt-8 bg-gray-900 p-6 rounded-lg shadow-lg">
        {isLoading ? (
          <p className="text-gray-400 text-center">Loading...</p>
        ) : isError ? (
          <p className="text-red-400 text-center p-4">Orders service unavailable</p>
        ) : orders.length === 0 ? (
          <p className="text-gray-400 text-center p-4">No orders yet</p>
        ) : (
          <table className="w-full text-white">
            <thead>
              <tr className="border-b border-gray-600">
                <th className="py-2 px-4 text-left">Order</th>
                <th className="py-2 px-4 text-left">Customer</th>
                <th className="py-2 px-4 text-left">Items</th>
                <th className="py-2 px-4 text-left">Total</th>
                <th className="py-2 px-4 text-left">Status</th>
                <th className="py-2 px-4 text-left">Payment ref</th>
                <th className="py-2 px-4 text-left">Date</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr
                  key={order.id}
                  className="border-b border-gray-800 hover:bg-gray-800 transition"
                >
                  <td className="p-3 font-mono text-xs">{order.id}</td>
                  <td className="p-3 font-mono text-xs">{order.userId}</td>
                  <td className="p-3">
                    {order.items.reduce((sum, item) => sum + item.quantity, 0)}
                  </td>
                  <td className="p-3">${order.total.toFixed(2)}</td>
                  <td className="p-3">{order.status}</td>
                  <td className="p-3 font-mono text-xs">{order.paymentRef}</td>
                  <td className="p-3">{new Date(order.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Orders;
