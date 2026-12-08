'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axiosInstance from '../../../utils/axoisInstance';
import { firstImage, formatPrice, Product } from '../../../utils/products';
import { useCart } from '../../../store/cart';

const fetchProduct = async (id: string): Promise<Product> => {
  const response = await axiosInstance.get(`/product/api/products/${id}`);
  return response.data.product;
};

const ProductDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { data: product, isLoading, isError } = useQuery({
    queryKey: ['product', id],
    queryFn: () => fetchProduct(id),
    retry: false,
  });
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [activeImage, setActiveImage] = useState(0);

  if (isLoading) return <div className="m-auto w-[80%] py-10">Loading...</div>;
  if (isError || !product) {
    return (
      <div className="m-auto w-[80%] py-10">
        <p className="mb-4">Product not found.</p>
        <Link href="/products" className="text-[#3489FF] underline">
          Back to products
        </Link>
      </div>
    );
  }

  const soldOut = product.stock <= 0;
  const image = product.images?.[activeImage]?.file_url ?? firstImage(product);

  const handleAdd = () => {
    addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      image: firstImage(product),
      stock: product.stock,
      quantity,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className="m-auto w-[80%] py-10">
      <Link href="/products" className="mb-6 inline-block text-[#3489FF]">
        &larr; Back to products
      </Link>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
        <div>
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt={product.name}
              className="h-96 w-full rounded border border-gray-200 object-cover"
            />
          ) : (
            <div className="flex h-96 w-full items-center justify-center bg-gray-100 text-gray-400">
              No image
            </div>
          )}
          {product.images?.length > 1 && (
            <div className="mt-3 flex gap-2">
              {product.images.map((img, index) => (
                <button
                  key={img.fileId}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={`h-16 w-16 overflow-hidden rounded border-2 ${
                    index === activeImage ? 'border-[#3489FF]' : 'border-gray-200'
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.file_url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="text-sm text-gray-500">{product.category}</p>
          <h1 className="mt-1 text-3xl font-semibold">{product.name}</h1>
          <p className="mt-3 text-2xl font-semibold">
            {formatPrice(product.price)}
          </p>
          <p className="mt-1 text-sm text-gray-500">
            {soldOut ? 'Out of stock' : `${product.stock} in stock`}
          </p>
          <p className="mt-5 whitespace-pre-line text-gray-700">
            {product.description}
          </p>

          <div className="mt-6 flex items-center gap-4">
            <label htmlFor="quantity" className="font-medium">
              Quantity
            </label>
            <input
              id="quantity"
              type="number"
              min={1}
              max={Math.max(product.stock, 1)}
              value={quantity}
              disabled={soldOut}
              onChange={(e) => {
                const value = Math.floor(Number(e.target.value)) || 1;
                setQuantity(Math.min(Math.max(value, 1), Math.max(product.stock, 1)));
              }}
              className="h-10 w-20 rounded border border-gray-300 px-2"
            />
          </div>

          <button
            type="button"
            disabled={soldOut}
            onClick={handleAdd}
            className="mt-6 rounded bg-[#3489FF] px-8 py-3 font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-300"
          >
            {added ? 'Added!' : 'Add to cart'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;
