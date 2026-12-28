import type { InternalAxiosRequestConfig } from 'axios';
import { AxiosError } from 'axios';
import { describe, expect, it } from 'vitest';
import { ApiError } from '@lib/ApiError';
import axiosFactory from '@lib/axiosFactory';
import { MissingBaseURLError } from '@lib/axiosFactory';
import { adapterOf, reply } from '@test/adapter';

describe('axiosFactory', () => {
  it('usa la primera versión por defecto y use elige otra', async () => {
    const seen: string[] = [];
    const api = axiosFactory(
      { v1: 'http://a/v1', v2: 'http://a/v2' },
      {
        config: {
          adapter: adapterOf(async c => {
            seen.push(`${c.baseURL}${c.url}`);
            return reply(c, 200);
          }),
        },
      }
    );
    await api.get('/x');
    await api.get('/x', { use: 'v2' });
    expect(seen).toEqual(['http://a/v1/x', 'http://a/v2/x']);
  });

  it('los interceptores de petición corren en el orden dado', async () => {
    const order: string[] = [];
    const mark = (n: string) => ({
      request: (c: InternalAxiosRequestConfig) => {
        order.push(n);
        return c;
      },
    });
    const api = axiosFactory('http://a', {
      interceptors: [mark('1'), mark('2'), mark('3')],
      config: { adapter: adapterOf(async c => reply(c, 200)) },
    });
    await api.get('/x');
    expect(order).toEqual(['1', '2', '3']);
  });

  it('abort() y el signal de la petición cancelan los dos', async () => {
    const adapter = adapterOf(
      c =>
        new Promise((_, reject) =>
          c.signal!.addEventListener!('abort', () => reject(new AxiosError('x', 'ERR_CANCELED', c)))
        )
    );
    const api = axiosFactory('http://a', { config: { adapter } });
    const own = new AbortController();
    const a = api.get('/x', { signal: own.signal }).catch(e => e);
    own.abort();
    expect((await a).isCanceled).toBe(true);
    const b = api.get('/y', { signal: new AbortController().signal }).catch(e => e);
    api.abort();
    expect((await b).isCanceled).toBe(true);
  });

  it('una URL vacía rechaza con MissingBaseURLError', async () => {
    const api = axiosFactory(undefined);
    await expect(api.get('/x')).rejects.toBeInstanceOf(MissingBaseURLError);
  });

  it('los errores llegan como ApiError con status y mensaje del body', async () => {
    const api = axiosFactory('http://a', {
      config: {
        adapter: adapterOf(async c => reply(c, 422, { message: 'status must be one of: a, b' })),
      },
    });
    const error = await api.get('/x').catch(e => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(422);
    expect(error.message).toBe('status must be one of: a, b');
    expect(error.isClientError).toBe(true);
  });
});
