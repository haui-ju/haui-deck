import { describe, expect, it } from 'vitest';
import { ApiError, isRetryable } from '@haui-ju/api';
import { retryDelay, retryPolicy } from '@lib/retryPolicy';

describe('retryPolicy', () => {
  const server = new ApiError({ message: 'x', status: 503 });
  it('reintenta lo reintentable hasta 5 veces', () => {
    expect(retryPolicy(0, server)).toBe(true);
    expect(retryPolicy(4, server)).toBe(true);
    expect(retryPolicy(5, server)).toBe(false);
  });
  it('no reintenta 500, 4xx ni cancelaciones', () => {
    expect(isRetryable(new ApiError({ message: 'x', status: 500 }))).toBe(false);
    expect(isRetryable(new ApiError({ message: 'x', status: 404 }))).toBe(false);
    expect(isRetryable(new ApiError({ message: 'x', status: 0, isCanceled: true }))).toBe(false);
    expect(isRetryable(new ApiError({ message: 'x', status: 0, isNetwork: true }))).toBe(true);
    expect(isRetryable(new Error('x'))).toBe(false);
  });
  it('respeta Retry-After: espera lo pedido y no reintenta si es demasiado', () => {
    const asked = new ApiError({ message: 'x', status: 429, retryAfter: 3000 });
    const tooLong = new ApiError({ message: 'x', status: 429, retryAfter: 60_000 });
    expect(retryDelay(0, asked)).toBe(3000);
    expect(retryPolicy(0, asked)).toBe(true);
    expect(retryPolicy(0, tooLong)).toBe(false);
  });
  it('la espera se duplica con tope de 10 s', () => {
    expect([0, 1, 2, 3, 4].map(retryDelay)).toEqual([500, 1000, 2000, 4000, 8000]);
    expect(retryDelay(10)).toBe(10_000);
  });
});
