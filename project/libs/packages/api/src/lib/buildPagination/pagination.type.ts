export interface PaginationParams {
  page: number;
  pageSize: number;
  search?: string;
  order?: 'asc' | 'desc';
  field?: string;
}

export interface PaginationMeta extends Pick<PaginationParams, 'page' | 'pageSize'> {
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}
