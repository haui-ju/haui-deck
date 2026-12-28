import { describe, expect, it } from 'vitest';
import axiosFactory from '@lib/axiosFactory';
import createRequestId from '@interceptors/createRequestId';
import createRetry from '@interceptors/createRetry';
import { adapterOf, reply } from '@test/adapter';

describe('createRequestId', () => {
  it('pone el mismo id en los reintentos y lo deja en el ApiError', async () => {
    const ids: unknown[] = [];
    const api = axiosFactory('http://a', {
      interceptors: [createRequestId(), createRetry({ retries: 1, delay: 1 })],
      config: {
        adapter: adapterOf(async c => {
          ids.push(c.headers.get('X-Request-Id'));
          return reply(c, 503);
        }),
      },
    });
    const error = await api.get('/x').catch(e => e);
    expect(ids).toHaveLength(2);
    expect(ids[0]).toBe(ids[1]);
    expect(error.requestId).toBe(ids[0]);
  });
});
