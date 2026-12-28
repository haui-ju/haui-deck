import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@lib/ApiError';
import axiosFactory from '@lib/axiosFactory';
import createAuth from '@interceptors/createAuth';
import { adapterOf, reply } from '@test/adapter';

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
