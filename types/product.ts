export type ProductSize = "S" | "M" | "L";

export interface ProductVariant {
  id?: number;
  productId?: number;
  size: ProductSize;
  stock: number;
  sku: string;
}

export interface ProductImage {
  id?: number | string;
  productId?: number;
  imageUrl: string;
  position: number;
}

export interface Product {
  id: number;
  baseSku: string;
  model: string;
  name: string;
  description: string;
  composition: string;
  color: string;
  isPublic: boolean;
  gdlPrice: number;
  foreignerPrice: number;
  images: ProductImage[];
  variants: ProductVariant[];
}

export type ProductWithDetails = Product;

export type ProductImageInput = ProductImage & {
  previewUrl?: string;
  file?: File;
  fileName?: string;
};

export type ProductFormState = Omit<
  Product,
  "id" | "gdlPrice" | "foreignerPrice" | "images" | "variants"
> & {
  id?: number;
  gdlPrice: number | null;
  foreignerPrice: number | null;
  variants: (Omit<ProductVariant, "stock"> & { stock: number | null })[];
  images?: ProductImageInput[];
};

export type ProductCard = Pick<
  Product,
  "id" | "name" | "model" | "isPublic" | "gdlPrice"
> & {
  imageUrl?: string;
};

export type ProductSummary = Pick<Product, "id" | "name" | "isPublic"> & {
  totalStock: number;
};
