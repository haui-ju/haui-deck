import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import type { ProxyConfig } from '@typings/next.type';
import { createI18nProxy } from '../createI18nProxy';
import { i18nMatcher } from '../i18nMatcher';
import { STATIC_EXTENSIONS } from '../staticExtensions';

const config = {
  locales: ['es', 'en'],
  defaultLocale: 'es',
  persist: { storage: 'cookie', save: async () => undefined },
} as ProxyConfig;

const proxy = createI18nProxy(config);

const run = (path: string, headers: Record<string, string> = {}) =>
  proxy(new NextRequest(`http://localhost:5196${path}`, { headers }));

const location = (path: string, headers: Record<string, string> = {}) =>
  run(path, headers).headers.get('location');

describe('createI18nProxy', () => {
  it('una ruta con idioma válido continúa', () => {
    const response = run('/en/about');
    expect(response.headers.get('location')).toBeNull();
    expect(response.status).toBe(200);
  });

  it('sin idioma redirige (307) con el idioma por defecto', () => {
    const response = run('/about');
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost:5196/es/about');
  });

  it('la raíz redirige a /<idioma> y conserva la query', () => {
    expect(location('/?x=1')).toBe('http://localhost:5196/es?x=1');
  });

  it('usa Accept-Language por peso', () => {
    expect(location('/about', { 'accept-language': 'fr, en;q=0.8' })).toBe(
      'http://localhost:5196/en/about'
    );
  });

  it('la cookie manda sobre Accept-Language', () => {
    expect(location('/', { cookie: 'locale=es', 'accept-language': 'en' })).toBe(
      'http://localhost:5196/es'
    );
    expect(location('/', { cookie: 'locale=en', 'accept-language': 'es' })).toBe(
      'http://localhost:5196/en'
    );
  });

  it('una cookie inválida se ignora', () => {
    expect(location('/', { cookie: 'locale=xx', 'accept-language': 'en' })).toBe(
      'http://localhost:5196/en'
    );
  });

  it('con detect en false ignora Accept-Language', () => {
    const plain = createI18nProxy({ ...config, detect: false });
    const response = plain(
      new NextRequest('http://localhost:5196/', { headers: { 'accept-language': 'en' } })
    );
    expect(response.headers.get('location')).toBe('http://localhost:5196/es');
  });

  it('la redirección no se cachea y varía por cookie y cabecera', () => {
    const response = run('/');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(response.headers.get('vary')).toBe('Cookie, Accept-Language');
  });

  it('_next, api y archivos con extensión no se redirigen', () => {
    for (const path of ['/_next/static/a.js', '/api/x', '/favicon.ico', '/robots.txt']) {
      expect(location(path)).toBeNull();
    }
  });

  it('no hay redirección abierta con // al principio', () => {
    const target = new URL(location('//evil.com/x', { 'accept-language': 'en' }) ?? '');
    expect(target.host).toBe('localhost:5196');
    expect(target.pathname.startsWith('/en/')).toBe(true);
  });

  it('un idioma en otras mayúsculas redirige (308) a la forma canónica conservando la query', () => {
    const response = run('/EN/about?tab=1');
    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe('http://localhost:5196/en/about?tab=1');
    expect(location('/ES')).toBe('http://localhost:5196/es');
  });

  it('las rutas de metadatos y las internas de desarrollo no se prefijan', () => {
    const paths = [
      '/opengraph-image',
      '/twitter-image',
      '/icon',
      '/apple-icon',
      '/icon1',
      '/opengraph-image-3f2a',
      '/icon/0',
      '/__nextjs_original-stack-frame',
    ];
    for (const path of paths) expect(location(path)).toBeNull();
    expect(location('/iconography')).toBe('http://localhost:5196/es/iconography');
  });

  it('el matcher excluye las mismas rutas', () => {
    expect(i18nMatcher).toContain('__nextjs');
    expect(i18nMatcher).toContain('opengraph-image');
  });

  it('una ruta con punto que no es un archivo se prefija', () => {
    expect(location('/user/john.doe')).toBe('http://localhost:5196/es/user/john.doe');
    expect(location('/docs/v1.2')).toBe('http://localhost:5196/es/docs/v1.2');
  });

  it('las extensiones conocidas, sin importar mayúsculas, no se prefijan', () => {
    for (const path of ['/logo.PNG', '/a/b/app.webmanifest', '/data.json']) {
      expect(location(path)).toBeNull();
    }
  });

  it('/.well-known/ nunca se prefija', () => {
    expect(location('/.well-known/x')).toBeNull();
    expect(location('/.well-known/security.txt')).toBeNull();
  });

  it('valida su config al crearse', () => {
    expect(() => createI18nProxy({ ...config, locales: [] })).toThrow('locales');
    expect(() => createI18nProxy({ ...config, defaultLocale: 'fr' })).toThrow('defaultLocale');
    expect(() => createI18nProxy({ ...config, persist: { type: 'cookie', maxAge: 0 } })).toThrow(
      'maxAge'
    );
  });

  it('el matcher excluye las mismas extensiones y .well-known', () => {
    const matcher = new RegExp(`^${i18nMatcher.replace(/^\/\(/, '/(')}$`);
    for (const extension of STATIC_EXTENSIONS) expect(matcher.test(`/a.${extension}`)).toBe(false);
    expect(matcher.test('/.well-known/x')).toBe(false);
    expect(matcher.test('/user/john.doe')).toBe(true);
    expect(matcher.test('/about')).toBe(true);
  });
});
