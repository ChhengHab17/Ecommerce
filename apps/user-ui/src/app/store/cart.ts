'use client';

import { atom, useAtomValue, useSetAtom } from 'jotai';
import { atomWithStorage } from 'jotai/utils';

// The cart lives in the browser only (localStorage). Prices here are for display;
// order-service always re-reads prices from product-service when an order is placed.
export type CartItem = {
  productId: string;
  name: string;
  price: number;
  image?: string;
  quantity: number;
  stock: number;
};

export const cartAtom = atomWithStorage<CartItem[]>('cart', []);

export const cartCountAtom = atom((get) =>
  get(cartAtom).reduce((total, item) => total + item.quantity, 0),
);

export const cartTotalAtom = atom((get) =>
  get(cartAtom).reduce((total, item) => total + item.price * item.quantity, 0),
);

type AddInput = Omit<CartItem, 'quantity'> & { quantity?: number };

const addItemAtom = atom(null, (get, set, input: AddInput) => {
  const quantity = input.quantity ?? 1;
  const items = get(cartAtom);
  const existing = items.find((item) => item.productId === input.productId);
  // Never let the cart hold more than the stock we know about.
  const clamp = (n: number) => Math.min(n, input.stock);

  if (existing) {
    set(
      cartAtom,
      items.map((item) =>
        item.productId === input.productId
          ? { ...item, stock: input.stock, quantity: clamp(item.quantity + quantity) }
          : item,
      ),
    );
  } else {
    set(cartAtom, [...items, { ...input, quantity: clamp(quantity) }]);
  }
});

const setQuantityAtom = atom(
  null,
  (get, set, { productId, quantity }: { productId: string; quantity: number }) => {
    set(
      cartAtom,
      get(cartAtom)
        .map((item) =>
          item.productId === productId
            ? { ...item, quantity: Math.min(quantity, item.stock) }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  },
);

const removeItemAtom = atom(null, (get, set, productId: string) => {
  set(
    cartAtom,
    get(cartAtom).filter((item) => item.productId !== productId),
  );
});

const clearCartAtom = atom(null, (_get, set) => set(cartAtom, []));

export const useCart = () => ({
  items: useAtomValue(cartAtom),
  count: useAtomValue(cartCountAtom),
  total: useAtomValue(cartTotalAtom),
  addItem: useSetAtom(addItemAtom),
  setQuantity: useSetAtom(setQuantityAtom),
  removeItem: useSetAtom(removeItemAtom),
  clear: useSetAtom(clearCartAtom),
});
