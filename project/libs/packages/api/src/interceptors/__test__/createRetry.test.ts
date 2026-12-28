import { describe, expect, it } from 'vitest';
import axiosFactory from '@lib/axiosFactory';
import createRetry from '@interceptors/createRetry';
import { adapterOf, reply } from '@test/adapter';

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
