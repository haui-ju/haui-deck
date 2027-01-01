import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { wait } = require('../dist/me/sessions.service.js');

const port = Number(process.env.PORT ?? 5197);
const base = `http://localhost:${port}`;
const server = spawn('node', ['dist/main.js'], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });

const call = async (method, path, { session = 't1', body, signal, origin } = {}) => {
  const res = await fetch(base + path, {
    method,
    signal,
    headers: { ...(session ? { 'x-session': session } : {}), ...(body ? { 'content-type': 'application/json' } : {}), ...(origin ? { origin } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, headers: res.headers, json: text ? JSON.parse(text) : null };
};

try {
  for (let i = 0; i < 50; i++) {
    if (await fetch(base + '/openapi.json').then((r) => r.ok, () => false)) break;
    await new Promise((r) => setTimeout(r, 200));
  }

  let r = await call('GET', '/v1/me');
  assert.deepEqual(r.json, { name: 'Usuaria de prueba', locale: null });

  r = await call('PATCH', '/v1/me/locale', { body: { locale: 'it' } });
  assert.deepEqual(r.json, { locale: 'it' });
  assert.equal((await call('GET', '/v1/me')).json.locale, 'it');
  assert.equal((await call('GET', '/v1/me', { session: 't2' })).json.locale, null);

  r = await call('PATCH', '/v1/me/locale', { body: { locale: 'xx' } });
  assert.equal(r.status, 400);

  r = await call('POST', '/v1/control', { body: { scenario: 'bad-locale' } });
  assert.equal(r.json.scenario, 'bad-locale');
  assert.equal((await call('GET', '/v1/me')).json.locale, 'xx');
  await call('POST', '/v1/control', { body: { scenario: 'region' } });
  assert.equal((await call('GET', '/v1/me')).json.locale, 'pt-BR');
  await call('POST', '/v1/control', { body: { scenario: 'fail' } });
  assert.equal((await call('GET', '/v1/me')).status, 500);
  assert.equal((await call('POST', '/v1/control', { body: { scenario: 'nope' } })).status, 400);

  await call('POST', '/v1/control', { body: { scenario: 'slow', ms: 400 } });
  let t = Date.now();
  r = await call('GET', '/v1/me');
  assert.equal(r.status, 200);
  assert.ok(Date.now() - t >= 380);
  r = await call('GET', '/v1/control');
  assert.deepEqual(r.json.calls, { me: 6, locale: 1 });

  t = Date.now();
  const ac = new AbortController();
  setTimeout(() => ac.abort(), 150);
  await assert.rejects(call('GET', '/v1/slow?ms=5000', { signal: ac.signal }));
  assert.ok(Date.now() - t < 1000);
  assert.equal((await call('GET', '/v1/control')).status, 200);

  r = await call('GET', '/v1/slow?ms=100');
  assert.deepEqual(r.json, { ms: 100 });
  r = await call('GET', '/v1/fail?status=503');
  assert.equal(r.status, 503);
  assert.equal((await call('GET', '/v1/fail')).status, 500);

  r = await call('GET', '/v1/control', { session: null, origin: 'http://localhost:5194' });
  assert.equal(r.json.session, 'anon');
  assert.equal(r.headers.get('access-control-allow-origin'), 'http://localhost:5194');
  const pre = await fetch(base + '/v1/me', { method: 'OPTIONS', headers: { origin: 'http://localhost:5199', 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-session' } });
  assert.match(pre.headers.get('access-control-allow-headers') ?? '', /x-session/);
  assert.equal((await fetch(base + '/v1/me', { headers: { origin: 'http://localhost:9' } })).headers.get('access-control-allow-origin'), null);

  const started = Date.now();
  const controller = new AbortController();
  const waiting = wait(10000, controller.signal);
  controller.abort();
  assert.equal(await waiting, false);
  assert.ok(Date.now() - started < 100);

  console.log('smoke ok');
} finally {
  server.kill();
}
