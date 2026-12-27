import type { ProductStatusKnown } from './dictionary';

export interface ProductsOutput {
  page?: number;
  pageSize?: number;
  status?: ProductStatusKnown;
}

export interface ProductsOutputMapped {
  page?: number;
  pageSize?: number;
  status?: string;
}
