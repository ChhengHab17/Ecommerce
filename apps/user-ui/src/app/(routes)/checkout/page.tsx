'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CreditCard, Lock } from 'lucide-react';
import axiosInstance from '../../utils/axoisInstance';
import { errorMessage } from '../../utils/errorMessage';
import { formatPrice } from '../../utils/formatPrice';
import { useCart } from '../../store/cart';
import useMounted from '../../../hooks/useMounted';
import useUser from '../../../hooks/useUser';

type Order = { id: string };

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500 cursor-not-allowed';

const CheckoutPage = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isLoading } = useUser();
  const { items, total, clear: clearCart } = useCart();
  const mounted = useMounted();

  const payMutation = useMutation({
    // Only product ids and quantities are sent. order-service sets the prices.
    mutationFn: async () => {
      const response = await axiosInstance.post('/order/api/orders', {
        items: items.map(({ productId, quantity }) => ({ productId, quantity })),
      });
      return response.data.order as Order;
    },
    onSuccess: (order) => {
      clearCart();
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
      router.push(`/order-success?id=${order.id}`);
    },
  });

  const wrapper = (children: React.ReactNode) => (
    <div className="w-full py-10 min-h-[85vh] bg-[#f1f1f1]">
      <h1 className="text-2x font-Poppins font-bold text-center text-black">Checkout</h1>
      <p className="text-center text-lg font-medium py-3 text-black">Home . Cart . Checkout</p>
      <div className="w-[90%] md:w-[80%] max-w-5xl m-auto">{children}</div>
    </div>
  );

  if (!mounted || isLoading) {
    return wrapper(<div className="p-10 bg-white shadow rounded-lg text-center">Loading...</div>);
  }

  if (!user) {
    return wrapper(
      <div className="p-10 bg-white shadow rounded-lg text-center">
        <Lock className="mx-auto mb-3 text-gray-400" size={40} />
        <p className="text-lg font-medium mb-4">Please log in to check out</p>
        <Link
          href="/login?redirect=/checkout"
          className="inline-block bg-blue-500 text-white py-2 px-6 rounded-md hover:bg-blue-600"
        >
          Login
        </Link>
      </div>,
    );
  }

  if (items.length === 0) {
    return wrapper(
      <div className="p-10 bg-white shadow rounded-lg text-center">
        <p className="text-lg font-medium mb-4">Your cart is empty</p>
        <Link
          href="/products"
          className="inline-block bg-blue-500 text-white py-2 px-6 rounded-md hover:bg-blue-600"
        >
          Continue shopping
        </Link>
      </div>,
    );
  }

  return wrapper(
    <div className="flex flex-col lg:flex-row gap-6">
      <div className="flex-1 p-6 bg-white shadow rounded-lg">
        <h3 className="text-xl font-semibold mb-1 flex items-center gap-2">
          <CreditCard size={20} /> Payment
        </h3>
        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md p-3 mb-5">
          Demo payment: no card details are sent or stored, and no money is taken.
        </p>
        {/* Fixed demo values, read-only and outside any form, so nothing is ever submitted. */}
        <label className="block text-sm font-medium text-gray-700 mb-1">Name on card</label>
        <input className={`${inputClass} mb-4`} value={user.name} readOnly />
        <label className="block text-sm font-medium text-gray-700 mb-1">Card number</label>
        <input className={`${inputClass} mb-4`} value="4242 4242 4242 4242" readOnly />
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Expiry</label>
            <input className={inputClass} value="12/30" readOnly />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">CVC</label>
            <input className={inputClass} value="123" readOnly />
          </div>
        </div>
      </div>

      <div className="lg:w-80 h-fit p-6 bg-white shadow rounded-lg">
        <h3 className="text-xl font-semibold mb-4">Order summary</h3>
        <ul className="mb-4 space-y-2">
          {items.map((item) => (
            <li key={item.productId} className="flex justify-between text-sm text-gray-600">
              <span className="truncate pr-2">
                {item.name} × {item.quantity}
              </span>
              <span>{formatPrice(item.price * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between text-lg font-semibold border-t border-gray-200 pt-3 mb-5">
          <span>Total</span>
          <span>{formatPrice(total)}</span>
        </div>
        <button
          type="button"
          disabled={payMutation.isPending}
          onClick={() => payMutation.mutate()}
          className="w-full bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600 disabled:bg-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          {payMutation.isPending ? 'Paying...' : 'Pay (demo)'}
        </button>
        {payMutation.isError && (
          <p className="text-red-500 text-sm mt-2">{errorMessage(payMutation.error)}</p>
        )}
        <p className="text-xs text-gray-400 mt-3">
          The final price is checked by the server when you pay.
        </p>
      </div>
    </div>,
  );
};

export default CheckoutPage;
