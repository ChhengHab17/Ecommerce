'use client';

import Link from 'next/link';
import { Lock, Package } from 'lucide-react';
import useUser from '../../../hooks/useUser';
import useMyOrders from '../../../hooks/useMyOrders';
import OrderCard from '../../shared/components/orderCard';
import { errorMessage } from '../../utils/errorMessage';

const MyOrdersPage = () => {
  const { user, isLoading: userLoading } = useUser();
  const { data: orders, isLoading, isError, error } = useMyOrders(!!user);

  const content = () => {
    if (userLoading) return <p className="text-center text-gray-500">Loading...</p>;
    if (!user) {
      return (
        <div className="p-10 bg-white shadow rounded-lg text-center">
          <Lock className="mx-auto mb-3 text-gray-400" size={40} />
          <p className="text-lg font-medium mb-4">Please log in to see your orders</p>
          <Link
            href="/login?redirect=/orders"
            className="inline-block bg-blue-500 text-white py-2 px-6 rounded-md hover:bg-blue-600"
          >
            Login
          </Link>
        </div>
      );
    }
    if (isLoading) return <p className="text-center text-gray-500">Loading orders...</p>;
    if (isError) return <p className="text-center text-red-500">{errorMessage(error)}</p>;
    if (!orders?.length) {
      return (
        <div className="p-10 bg-white shadow rounded-lg text-center">
          <Package className="mx-auto mb-3 text-gray-400" size={40} />
          <p className="text-lg font-medium mb-4">You have no orders yet</p>
          <Link
            href="/products"
            className="inline-block bg-blue-500 text-white py-2 px-6 rounded-md hover:bg-blue-600"
          >
            Start shopping
          </Link>
        </div>
      );
    }
    return (
      <div className="space-y-4">
        {orders.map((order) => (
          <OrderCard key={order.id} order={order} />
        ))}
      </div>
    );
  };

  return (
    <div className="w-full py-10 min-h-[85vh] bg-[#f1f1f1]">
      <h1 className="text-2x font-Poppins font-bold text-center text-black">My orders</h1>
      <p className="text-center text-lg font-medium py-3 text-black">Home . My orders</p>
      <div className="w-[90%] md:w-[80%] max-w-3xl m-auto">{content()}</div>
    </div>
  );
};

export default MyOrdersPage;
