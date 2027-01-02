import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { watchVisibility } from '../index';

const setVisibility = (state: 'visible' | 'hidden') => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
};

const emit = () => document.dispatchEvent(new Event('visibilitychange'));

describe('watchVisibility', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setVisibility('visible');
  });

  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(document, 'visibilityState');
  });

  it('no llama antes de minInterval desde que se creó', () => {
    const run = vi.fn();
    const stop = watchVisibility(60_000, run);
    vi.advanceTimersByTime(59_999);
    emit();
    expect(run).not.toHaveBeenCalled();
    stop();
  });

  it('llama al volver pasado minInterval y no otra vez hasta que pase de nuevo', () => {
    const run = vi.fn();
    const stop = watchVisibility(60_000, run);
    vi.advanceTimersByTime(60_000);
    emit();
    emit();
    expect(run).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(59_999);
    emit();
    expect(run).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    emit();
    expect(run).toHaveBeenCalledTimes(2);
    stop();
  });

  it('ignora el cambio a oculta', () => {
    const run = vi.fn();
    const stop = watchVisibility(1_000, run);
    vi.advanceTimersByTime(5_000);
    setVisibility('hidden');
    emit();
    expect(run).not.toHaveBeenCalled();
    stop();
  });

  it('deja de escuchar al parar', () => {
    const run = vi.fn();
    const stop = watchVisibility(1_000, run);
    stop();
    vi.advanceTimersByTime(5_000);
    emit();
    expect(run).not.toHaveBeenCalled();
  });
});
