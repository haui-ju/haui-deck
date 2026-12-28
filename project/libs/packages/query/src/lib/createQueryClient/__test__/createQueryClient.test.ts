import { describe, expect, it, vi } from 'vitest';
import createQueryClient from '@lib/createQueryClient';

describe('createQueryClient', () => {
  it('mezcla defaultOptions por sección', () => {
    const c = createQueryClient({ defaultOptions: { queries: { staleTime: 1 } } });
    const q = c.getDefaultOptions().queries!;
    expect(q.staleTime).toBe(1);
    expect(q.gcTime).toBeUndefined();
    expect(c.getDefaultOptions().mutations?.retry).toBe(false);
    expect(q.retry).toBe(false);
  });
  it('onError se llama salvo cancelación y silent', async () => {
    const onError = vi.fn();
    const c = createQueryClient({ onError });
    const run = (fn: () => Promise<unknown>, meta?: Record<string, unknown>) =>
      c
        .getMutationCache()
        .build(c, { mutationFn: fn, meta })
        .execute(undefined)
        .catch(() => {});
    await run(() => Promise.reject(new Error('x')));
    await run(() => Promise.reject(new Error('x')), { silent: true });
    expect(onError).toHaveBeenCalledTimes(1);
  });
});
