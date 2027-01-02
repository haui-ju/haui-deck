import { afterEach, describe, expect, it, vi } from 'vitest';
import { configure, reportError, resetConfig, resolveTimeout } from '../index';

afterEach(() => {
  resetConfig();
  vi.restoreAllMocks();
});

describe('config', () => {
  it('los tiempos por defecto son 300, 100 y 30 000 ms', () => {
    expect(resolveTimeout('ask')).toBe(300);
    expect(resolveTimeout('countTabs')).toBe(100);
    expect(resolveTimeout('waitFor')).toBe(30_000);
  });

  it('prioridad: la llamada, luego config, luego el valor por defecto', () => {
    configure({ timeouts: { ask: 500 } });
    expect(resolveTimeout('ask')).toBe(500);
    expect(resolveTimeout('ask', 10)).toBe(10);
    expect(resolveTimeout('waitFor')).toBe(30_000);
  });

  it('un 0 de la llamada se respeta', () => {
    expect(resolveTimeout('ask', 0)).toBe(0);
  });

  it('configure se suma a lo anterior', () => {
    configure({ timeouts: { ask: 1 } });
    configure({ timeouts: { countTabs: 2 } });
    expect(resolveTimeout('ask')).toBe(1);
    expect(resolveTimeout('countTabs')).toBe(2);
  });

  it('sin onSubscribeError los errores van a console.error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const error = new Error('x');
    reportError(error, 'root:a');
    expect(spy).toHaveBeenCalledWith(error, 'root:a');
  });

  it('con onSubscribeError lo llama con el error y el canal', () => {
    const handler = vi.fn();
    configure({ onSubscribeError: handler });
    const error = new Error('x');
    reportError(error, 'root:a');
    expect(handler).toHaveBeenCalledWith(error, 'root:a');
  });

  it('si onSubscribeError lanza, no se propaga', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    configure({
      onSubscribeError: () => {
        throw new Error('dentro');
      },
    });
    expect(() => reportError(new Error('x'), 'root:a')).not.toThrow();
    expect(spy).toHaveBeenCalled();
  });
});
