'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axiosInstance from '../../utils/axoisInstance';
import { firstImage, formatPrice, Product } from '../../utils/products';
import { useCart } from '../../store/cart';

const fetchProducts = async (): Promise<Product[]> => {
  const response = await axiosInstance.get('/product/api/products');
  return response.data.products;
};

const ProductsPage = () => {
  const { data: products, isLoading, isError } = useQuery({
    queryKey: ['products'],
    queryFn: fetchProducts,
  });
  const { addItem } = useCart();
  const [justAdded, setJustAdded] = useState<string | null>(null);

  const handleAdd = (product: Product) => {
    addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      image: firstImage(product),
      stock: product.stock,
    });
    setJustAdded(product.id);
    setTimeout(() => setJustAdded((id) => (id === product.id ? null : id)), 1500);
  };

  return (
    <div className="m-auto w-[80%] py-10">
      <h1 className="mb-6 text-2xl font-semibold">Products</h1>

      {isLoading && <p>Loading products...</p>}
      {isError && (
        <p className="text-red-500">Could not load products. Please try again.</p>
      )}
      {products && products.length === 0 && <p>No products yet.</p>}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {products?.map((product) => {
          const image = firstImage(product);
          const soldOut = product.stock <= 0;
          return (
            <div
              key={product.id}
              className="flex flex-col rounded border border-gray-200 bg-white p-4"
            >
              <Link href={`/products/${product.id}`}>
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={image}
                    alt={product.name}
                    className="mb-3 h-48 w-full object-cover"
                  />
                ) : (
                  <div className="mb-3 flex h-48 w-full items-center justify-center bg-gray-100 text-gray-400">
                    No image
                  </div>
                )}
                <h2 className="font-medium">{product.name}</h2>
              </Link>
              <p className="mt-1 text-lg font-semibold">
                {formatPrice(product.price)}
              </p>
              <p className="text-sm text-gray-500">
                {soldOut ? 'Out of stock' : `${product.stock} in stock`}
              </p>
              <button
                type="button"
                disabled={soldOut}
                onClick={() => handleAdd(product)}
                className="mt-3 rounded bg-[#3489FF] py-2 font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-300"
              >
                {justAdded === product.id ? 'Added!' : 'Add to cart'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ProductsPage;
