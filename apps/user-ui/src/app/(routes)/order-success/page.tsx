'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import useMyOrders from '../../../hooks/useMyOrders';
import OrderCard from '../../shared/components/orderCard';

const OrderSuccess = () => {
  const id = useSearchParams().get('id');
  const { data: orders, isLoading } = useMyOrders();
  const order = orders?.find((o) => o.id === id);

  return (
    <div className="w-[90%] md:w-[80%] max-w-2xl m-auto">
      <div className="p-8 bg-white shadow rounded-lg text-center mb-6">
        <CheckCircle2 className="mx-auto mb-3 text-green-500" size={48} />
        <h3 className="text-2xl font-semibold mb-1">Thank you for your order!</h3>
        <p className="text-gray-500">Your demo payment was successful.</p>
      </div>
      {isLoading && <p className="text-center text-gray-500">Loading order...</p>}
      {order && <OrderCard order={order} />}
      <div className="flex justify-center gap-4 mt-6">
        <Link
          href="/orders"
          className="bg-blue-500 text-white py-2 px-6 rounded-md hover:bg-blue-600"
        >
          My orders
        </Link>
        <Link
          href="/products"
          className="border border-blue-500 text-blue-500 py-2 px-6 rounded-md hover:bg-blue-50"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
};

const OrderSuccessPage = () => (
  <div className="w-full py-10 min-h-[85vh] bg-[#f1f1f1]">
    <h1 className="text-2x font-Poppins font-bold text-center text-black">Order placed</h1>
    <p className="text-center text-lg font-medium py-3 text-black">Home . Order placed</p>
    {/* useSearchParams needs a Suspense boundary in the Next.js app router. */}
    <Suspense>
      <OrderSuccess />
    </Suspense>
  </div>
);

export default OrderSuccessPage;
