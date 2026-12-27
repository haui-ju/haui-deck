import type { ProductStatus, ProductStatusApi } from './dictionary';

export interface ProductApi {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  status: ProductStatusApi;
  tags: string[];
  createdAt: string;
}

export interface ProductsInput {
  items: ProductApi[];
  meta: { page: number; pageSize: number; total: number };
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  status: ProductStatus;
  tags: string[];
  createdAt: Date;
}

export interface ProductsInputMapped {
  items: Product[];
  meta: { page: number; pageSize: number; total: number };
}
