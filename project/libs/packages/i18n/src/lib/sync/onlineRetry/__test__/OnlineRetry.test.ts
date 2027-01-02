import { describe, expect, it, vi } from 'vitest';
import { OnlineRetry } from '../index';

describe('OnlineRetry', () => {
  it('llama a run una sola vez al volver la red', () => {
    const run = vi.fn();
    new OnlineRetry().wait(run);
    globalThis.dispatchEvent(new Event('online'));
    globalThis.dispatchEvent(new Event('online'));
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('pedir otra espera cancela la anterior y cancel() las quita todas', () => {
    const first = vi.fn();
    const second = vi.fn();
    const retry = new OnlineRetry();
    retry.wait(first);
    retry.wait(second);
    globalThis.dispatchEvent(new Event('online'));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    const third = vi.fn();
    retry.wait(third);
    retry.cancel();
    retry.cancel();
    globalThis.dispatchEvent(new Event('online'));
    expect(third).not.toHaveBeenCalled();
  });

  it('reconoce los fallos de red y no los demás', () => {
    expect(OnlineRetry.isNetworkFailure(new TypeError('Failed to fetch'))).toBe(true);
    const chunk = new Error('Loading chunk 3 failed');
    chunk.name = 'ChunkLoadError';
    expect(OnlineRetry.isNetworkFailure(chunk)).toBe(true);
    expect(OnlineRetry.isNetworkFailure(new Error('roto'))).toBe(false);
    expect(OnlineRetry.isNetworkFailure('roto')).toBe(false);
    vi.stubGlobal('navigator', { onLine: false });
    expect(OnlineRetry.isNetworkFailure(new Error('roto'))).toBe(true);
    vi.unstubAllGlobals();
  });
});
