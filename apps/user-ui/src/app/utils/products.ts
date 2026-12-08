export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  subCategory?: string | null;
  stock: number;
  images: { file_url: string; fileId: string }[];
};

export const formatPrice = (price: number) => `$${price.toFixed(2)}`;

export const firstImage = (product: Product) => product.images?.[0]?.file_url;
