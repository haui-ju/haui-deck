import { describe, expect, it } from 'vitest';
import axiosFactory from '@lib/axiosFactory';
import createIdempotencyKey from '@interceptors/createIdempotencyKey';
import createRetry from '@interceptors/createRetry';
import { adapterOf, reply } from '@test/adapter';

describe('createIdempotencyKey + createRetry', () => {
  const build = (withKey: boolean) => {
    const calls: unknown[] = [];
    const interceptors = [createRetry({ retries: 1, delay: 1 })];
    if (withKey) interceptors.unshift(createIdempotencyKey());
    const api = axiosFactory('http://a', {
      interceptors,
      config: {
        adapter: adapterOf(async c => {
          calls.push(c.headers.get('Idempotency-Key'));
          return reply(c, 503);
        }),
      },
    });
    return { api, calls };
  };

  it('un POST con llave se reintenta con la misma llave', async () => {
    const { api, calls } = build(true);
    await api.post('/x', {}).catch(() => null);
    expect(calls).toHaveLength(2);
    expect(calls[0]).toBeTruthy();
    expect(calls[0]).toBe(calls[1]);
  });

  it('un POST sin llave no se reintenta y un GET no recibe llave', async () => {
    const { api, calls } = build(false);
    await api.post('/x', {}).catch(() => null);
    expect(calls).toHaveLength(1);
    const withKey = build(true);
    await withKey.api.get('/x').catch(() => null);
    expect(withKey.calls[0]).toBeUndefined();
  });
});
