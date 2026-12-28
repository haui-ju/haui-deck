import { describe, expect, it } from 'vitest';
import buildPagination from '@lib/buildPagination';

describe('buildPagination', () => {
  it('calcula lo que falta y respeta lo que viene', () => {
    expect(buildPagination({ page: 1, pageSize: 20, totalItems: 45 })).toEqual({
      page: 1,
      pageSize: 20,
      totalItems: 45,
      totalPages: 3,
      hasNextPage: true,
      hasPrevPage: false,
    });
    expect(buildPagination({ page: 3, pageSize: 20, totalItems: 45 }).hasNextPage).toBe(false);
  });
});
