import type { ProductStatusKnown } from '../list.get/dictionary';

export interface CreateProductOutput {
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  status?: ProductStatusKnown;
  tags?: string[];
}

export interface CreateProductOutputMapped {
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  status?: string;
  tags?: string[];
}
