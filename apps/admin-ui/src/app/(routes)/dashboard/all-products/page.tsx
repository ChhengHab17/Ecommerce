'use client';
import { ChevronRight, Plus, Trash } from 'lucide-react';
import React from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axiosInstance from 'apps/admin-ui/src/utils/axoisInstance';
import { DeleteConfirmModal } from 'apps/admin-ui/src/shared/components/modals/delete.confirm';

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  images: { file_url: string; fileId: string }[];
};

const AllProducts = () => {
  const [selected, setSelected] = React.useState<Product | null>(null);
  const queryClient = useQueryClient();

  const { data: products = [], isLoading, isError } = useQuery<Product[]>({
    queryKey: ['products'],
    queryFn: async () => {
      const response = await axiosInstance.get('/product/api/products');
      return response.data?.products || [];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await axiosInstance.delete(`/product/api/products/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setSelected(null);
    },
  });

  return (
    <div className="w-full min-h-screen p-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl text-white font-semibold">All Products</h1>
        <Link
          href="/dashboard/create-product"
          className="bg-blue-500 hover:bg-blue-600 text-white font-semibold py-2 px-4 rounded flex items-center gap-1"
        >
          <Plus size={18} /> Create Product
        </Link>
      </div>
      <div className="flex items-center text-white">
        <Link href="/dashboard" className="text-[#80Deea] cursor-pointer">
          Dashboard
        </Link>
        <ChevronRight size={20} className="opacity-[0.8]" />
        <span>All Products</span>
      </div>
      <div className="mt-8 bg-gray-900 p-6 rounded-lg shadow-lg">
        {isLoading ? (
          <p className="text-gray-400 text-center">Loading...</p>
        ) : isError ? (
          <p className="text-red-400 text-center p-4">Could not load products</p>
        ) : products.length === 0 ? (
          <p className="text-gray-400 text-center p-4">No products yet</p>
        ) : (
          <table className="w-full text-white">
            <thead>
              <tr className="border-b border-gray-600">
                <th className="py-2 px-4 text-left">Image</th>
                <th className="py-2 px-4 text-left">Name</th>
                <th className="py-2 px-4 text-left">Category</th>
                <th className="py-2 px-4 text-left">Price</th>
                <th className="py-2 px-4 text-left">Stock</th>
                <th className="py-2 px-4 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr
                  key={product.id}
                  className="border-b border-gray-800 hover:bg-gray-800 transition"
                >
                  <td className="p-3">
                    {product.images?.[0]?.file_url && (
                      <img
                        src={product.images[0].file_url}
                        alt={product.name}
                        className="w-12 h-12 object-cover rounded"
                      />
                    )}
                  </td>
                  <td className="p-3">{product.name}</td>
                  <td className="p-3">{product.category}</td>
                  <td className="p-3">${product.price.toFixed(2)}</td>
                  <td className={`p-3 ${product.stock === 0 ? 'text-red-400' : ''}`}>
                    {product.stock}
                  </td>
                  <td className="p-3">
                    <button
                      className="text-red-400 hover:text-red-300 transition"
                      onClick={() => setSelected(product)}
                      aria-label={`Delete ${product.name}`}
                    >
                      <Trash size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {deleteMutation.isError && (
          <p className="text-red-400 text-sm mt-2">Could not delete the product</p>
        )}
      </div>
      {selected && (
        <DeleteConfirmModal
          title="Delete Product"
          name={selected.name}
          isPending={deleteMutation.isPending}
          onClose={() => setSelected(null)}
          onConfirm={() => deleteMutation.mutate(selected.id)}
        />
      )}
    </div>
  );
};

export default AllProducts;
