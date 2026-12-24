import { afterEach, describe, expect, it, vi } from 'vitest';
import { Api } from '@lib/api';

const respond = (status: number, body: unknown) =>
  vi.fn().mockResolvedValue({ ok: status < 400, status, json: async () => body });

describe('Api', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('arma la URL con baseUrl y omite los parámetros undefined', async () => {
    const fetchMock = respond(200, { ok: true });
    vi.stubGlobal('fetch', fetchMock);
    Api.configure({ baseUrl: 'http://api.test' });
    await Api.get('/v2/users/list', { params: { pnum: 1, size: undefined } });
    expect(String(fetchMock.mock.calls[0][0])).toBe('http://api.test/v2/users/list?pnum=1');
  });

  it('agrega las cabeceras de getHeaders y envía el body como JSON', async () => {
    const fetchMock = respond(201, {});
    vi.stubGlobal('fetch', fetchMock);
    Api.configure({
      baseUrl: 'http://api.test',
      getHeaders: () => ({ Authorization: 'Bearer x' }),
    });
    await Api.post('/v2/users', { body: { nombre: 'Ana' } });
    const init = fetchMock.mock.calls[0][1];
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer x',
      'Content-Type': 'application/json',
    });
    expect(init.body).toBe('{"nombre":"Ana"}');
  });

  it('lanza un error con método, path y status cuando la respuesta falla', async () => {
    vi.stubGlobal('fetch', respond(500, {}));
    Api.configure({ baseUrl: 'http://api.test' });
    await expect(Api.get('/v2/users/list')).rejects.toThrow('GET /v2/users/list → 500');
  });

  it('devuelve undefined con 204', async () => {
    vi.stubGlobal('fetch', respond(204, null));
    Api.configure({ baseUrl: 'http://api.test' });
    await expect(Api.delete('/v2/users/1')).resolves.toBeUndefined();
  });
});
