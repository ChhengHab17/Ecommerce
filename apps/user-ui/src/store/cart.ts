'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAtom } from 'jotai';
import { atomWithStorage } from 'jotai/utils';

// The cart lives only in the browser (localStorage). Prices here are for display:
// order-service always charges the current price from product-service.
export type CartItem = {
  productId: string;
  name: string;
  price: number;
  image?: string;
  quantity: number;
};

export type AddToCartProduct = Omit<CartItem, 'quantity'>;

export const cartAtom = atomWithStorage<CartItem[]>('cart', []);

const useCart = () => {
  const [items, setItems] = useAtom(cartAtom);
  // localStorage is only readable in the browser, so show an empty cart until mounted.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Used by the product list and product pages.
  const addToCart = useCallback(
    (product: AddToCartProduct, quantity = 1) =>
      setItems((current) => {
        const existing = current.find((item) => item.productId === product.productId);
        if (existing) {
          return current.map((item) =>
            item.productId === product.productId
              ? { ...item, quantity: item.quantity + quantity }
              : item,
          );
        }
        return [...current, { ...product, quantity }];
      }),
    [setItems],
  );

  const updateQuantity = useCallback(
    (productId: string, quantity: number) =>
      setItems((current) =>
        current.map((item) =>
          item.productId === productId ? { ...item, quantity: Math.max(1, quantity) } : item,
        ),
      ),
    [setItems],
  );

  const removeFromCart = useCallback(
    (productId: string) =>
      setItems((current) => current.filter((item) => item.productId !== productId)),
    [setItems],
  );

  const clearCart = useCallback(() => setItems([]), [setItems]);

  const visibleItems = mounted ? items : [];
  const total = visibleItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const count = visibleItems.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items: visibleItems,
    total,
    count,
    mounted,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
  };
};

export default useCart;
