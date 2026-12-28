import type { AxiosResponse } from 'axios';
import { AxiosError } from 'axios';
import { describe, expect, it } from 'vitest';
import axiosFactory from '@lib/axiosFactory';
import createRetry from '@interceptors/createRetry';
import { adapterOf, reply } from '@test/adapter';

describe('Retry-After', () => {
  const build = (header: string, maxRetryAfter?: number) => {
    let calls = 0;
    const api = axiosFactory('http://a', {
      interceptors: [createRetry({ retries: 1, delay: 5000, maxRetryAfter })],
      config: {
        adapter: adapterOf(async c => {
          calls += 1;
          if (calls === 1) {
            const response = {
              data: {},
              status: 429,
              statusText: '',
              headers: { 'retry-after': header },
              config: c,
            } as unknown as AxiosResponse;
            return Promise.reject(new AxiosError('429', 'ERR_BAD_REQUEST', c, null, response));
          }
          return reply(c, 200);
        }),
      },
    });
    return { api, calls: () => calls };
  };

  it('espera lo que pide el servidor en vez de la espera calculada', async () => {
    const { api, calls } = build('0');
    const started = Date.now();
    await api.get('/x');
    expect(calls()).toBe(2);
    expect(Date.now() - started).toBeLessThan(1000);
  });

  it('si pide más que el tope no reintenta', async () => {
    const { api, calls } = build('120', 1000);
    await expect(api.get('/x')).rejects.toMatchObject({ status: 429 });
    expect(calls()).toBe(1);
  });
});
