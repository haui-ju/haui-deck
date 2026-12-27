import type { CreateProductOutput, CreateProductOutputMapped } from '../create.post/output.type';

export interface UpdateProductOutput extends CreateProductOutput {
  id: string;
}

export type UpdateProductOutputMapped = CreateProductOutputMapped;
