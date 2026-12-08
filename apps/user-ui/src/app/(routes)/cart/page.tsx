'use client';

import Link from 'next/link';
import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { useCart } from '../../store/cart';
import useMounted from '../../../hooks/useMounted';
import { formatPrice } from '../../utils/formatPrice';

const CartPage = () => {
  const { items, total, count, setQuantity, removeItem } = useCart();
  const mounted = useMounted();

  return (
    <div className="w-full py-10 min-h-[85vh] bg-[#f1f1f1]">
      <h1 className="text-2x font-Poppins font-bold text-center text-black">Cart</h1>
      <p className="text-center text-lg font-medium py-3 text-black">Home . Cart</p>

      <div className="w-[90%] md:w-[80%] max-w-5xl m-auto">
        {!mounted ? (
          <div className="p-10 bg-white shadow rounded-lg text-center">Loading...</div>
        ) : items.length === 0 ? (
          <div className="p-10 bg-white shadow rounded-lg text-center">
            <ShoppingCart className="mx-auto mb-3 text-gray-400" size={40} />
            <p className="text-lg font-medium mb-4">Your cart is empty</p>
            <Link
              href="/products"
              className="inline-block bg-blue-500 text-white py-2 px-6 rounded-md hover:bg-blue-600"
            >
              Continue shopping
            </Link>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="flex-1 bg-white shadow rounded-lg divide-y divide-gray-100">
              {items.map((item) => (
                <div key={item.productId} className="flex items-center gap-4 p-4">
                  <div className="h-20 w-20 shrink-0 rounded-md bg-gray-100 overflow-hidden">
                    {item.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{item.name}</p>
                    <p className="text-gray-500 text-sm">{formatPrice(item.price)}</p>
                  </div>
                  <div className="flex items-center border border-gray-300 rounded-md">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${item.name}`}
                      className="p-2 disabled:text-gray-300"
                      disabled={item.quantity <= 1}
                      onClick={() => setQuantity({ productId: item.productId, quantity: item.quantity - 1 })}
                    >
                      <Minus size={16} />
                    </button>
                    <span className="w-8 text-center font-medium">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${item.name}`}
                      className="p-2 disabled:text-gray-300"
                      disabled={item.quantity >= item.stock}
                      onClick={() => setQuantity({ productId: item.productId, quantity: item.quantity + 1 })}
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <p className="w-24 text-right font-semibold">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    className="p-2 text-gray-400 hover:text-red-500"
                    onClick={() => removeItem(item.productId)}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>

            <div className="lg:w-80 h-fit p-6 bg-white shadow rounded-lg">
              <h3 className="text-xl font-semibold mb-4">Order summary</h3>
              <div className="flex justify-between text-gray-600 mb-2">
                <span>Items</span>
                <span>{count}</span>
              </div>
              <div className="flex justify-between text-lg font-semibold border-t border-gray-200 pt-3 mb-5">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
              <Link
                href="/checkout"
                className="block w-full text-center bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600"
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;
