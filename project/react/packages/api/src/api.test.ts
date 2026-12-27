import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { AxiosError } from 'axios';
import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  axiosFactory,
  buildPagination,
  createAuth,
  createIdempotencyKey,
  createRequestId,
  createRetry,
} from './index';
import { MissingBaseURLError } from './axiosFactory';

const reply = (
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown = {}
): Promise<AxiosResponse> => {
  const response = { data, status, statusText: '', headers: {}, config } as AxiosResponse;
  if (status < 400) return Promise.resolve(response);
  return Promise.reject(
    new AxiosError(`status ${status}`, 'ERR_BAD_RESPONSE', config, null, response)
  );
};

const adapterOf = (
  fn: (config: InternalAxiosRequestConfig) => Promise<AxiosResponse>
): AxiosAdapter => fn as AxiosAdapter;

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

describe('createAuth', () => {
  it('dos 401 simultáneos renuevan una sola vez y se repiten con el token nuevo', async () => {
    let token = 'old';
    const refreshFn = vi.fn(async () => {
      await new Promise(r => setTimeout(r, 20));
      token = 'new';
      return 'new';
    });
    const auth = createAuth({ getToken: () => token, refreshFn, canRefresh: () => true });
    const calls: string[] = [];
    const api = axiosFactory('http://a', {
      interceptors: [auth.bearer, auth.refresher],
      config: {
        adapter: adapterOf(async c => {
          const header = String(c.headers.Authorization);
          calls.push(header);
          if (header === 'Bearer old') return reply(c, 401);
          return reply(c, 200, { ok: true });
        }),
      },
    });
    const [a, b] = await Promise.all([api.get('/a'), api.get('/b')]);
    expect(a.data).toEqual({ ok: true });
    expect(b.data).toEqual({ ok: true });
    expect(refreshFn).toHaveBeenCalledTimes(1);
  });

  it('si la renovación falla llama a onSessionLost y rechaza', async () => {
    const onSessionLost = vi.fn();
    const auth = createAuth({
      getToken: () => 'old',
      refreshFn: async () => {
        throw new Error('no');
      },
      onSessionLost,
      canRefresh: () => true,
    });
    const api = axiosFactory('http://a', {
      interceptors: [auth.bearer, auth.refresher],
      config: { adapter: adapterOf(async c => reply(c, 401)) },
    });
    await expect(api.get('/a')).rejects.toBeInstanceOf(ApiError);
    expect(onSessionLost).toHaveBeenCalledTimes(1);
  });

  it('un 401 que ya se reintentó no vuelve a renovar', async () => {
    const refreshFn = vi.fn(async () => 'new');
    const auth = createAuth({ getToken: () => 'x', refreshFn, canRefresh: () => true });
    const api = axiosFactory('http://a', {
      interceptors: [auth.bearer, auth.refresher],
      config: { adapter: adapterOf(async c => reply(c, 401)) },
    });
    await expect(api.get('/a')).rejects.toMatchObject({ status: 401 });
    expect(refreshFn).toHaveBeenCalledTimes(1);
  });
});

describe('createRetry', () => {
  it('reintenta un GET que da 503 y no un POST', async () => {
    let gets = 0;
    let posts = 0;
    const api = axiosFactory('http://a', {
      interceptors: [createRetry({ retries: 2, delay: 1 })],
      config: {
        adapter: adapterOf(async c => {
          if (c.method === 'get') {
            gets += 1;
            if (gets < 3) return reply(c, 503);
            return reply(c, 200);
          }
          posts += 1;
          return reply(c, 503);
        }),
      },
    });
    expect((await api.get('/a')).status).toBe(200);
    expect(gets).toBe(3);
    await expect(api.post('/a', {})).rejects.toMatchObject({ status: 503 });
    expect(posts).toBe(1);
  });
});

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
