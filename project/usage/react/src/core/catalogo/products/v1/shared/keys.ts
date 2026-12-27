export const PRODUCTS_KEYS = {
  all: ['products'] as const,
  list: (page?: number, pageSize?: number, status?: string) =>
    [...PRODUCTS_KEYS.all, 'list', page, pageSize, status] as const,
  detail: (id?: string) => [...PRODUCTS_KEYS.all, 'detail', id] as const,
};
