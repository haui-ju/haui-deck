import type { PaginationMeta } from './pagination.type';

/**
 * Arma el `PaginationMeta` de una respuesta: `totalPages`, `hasNextPage` y `hasPrevPage` se calculan desde `page`, `pageSize` y `totalItems`.
 *
 * @param page - `number`. Página actual.
 * @param pageSize - `number`. Elementos por página.
 * @param totalItems - `number`. Total de elementos en todas las páginas.
 *
 * @returns `PaginationMeta`. La paginación completa de la respuesta.
 *
 * @example
 * buildPagination({ page: 1, pageSize: 20, totalItems: 45 }); // totalPages 3, hasNextPage true
 */
const buildPagination = ({
  page,
  pageSize,
  totalItems,
}: Pick<PaginationMeta, 'page' | 'pageSize' | 'totalItems'>): PaginationMeta => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  return {
    page,
    pageSize,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
};

export default buildPagination;
