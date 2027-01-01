import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPersist } from '../../i18n/persist/createPersist';
import { PendingSave } from '../index';

const persistence = createPersist({ storage: 'localStorage' });

const make = (save?: (locale: string) => Promise<void>) => {
  const onError = vi.fn();
  const pending = new PendingSave({ persistence, locales: ['es', 'en'], save, onError });
  return { pending, onError };
};

const failing = () => vi.fn<(locale: string) => Promise<void>>().mockRejectedValue(new Error('x'));

describe('PendingSave', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('mark guarda el idioma en <nombre>-pending y avisa a los suscriptores', () => {
    const { pending } = make(failing());
    const listener = vi.fn();
    pending.subscribe(listener);
    pending.mark('en');
    expect(pending.isPending()).toBe(true);
    expect(pending.getLocale()).toBe('en');
    expect(localStorage.getItem('locale-pending')).toBe('en');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('lee un pendiente guardado y descarta un idioma que no existe', () => {
    localStorage.setItem('locale-pending', 'en');
    expect(make().pending.getLocale()).toBe('en');
    localStorage.setItem('locale-pending', 'xx');
    expect(make().pending.isPending()).toBe(false);
  });

  it('reintenta a los 2 s, 10 s y 30 s y luego espera', async () => {
    const save = failing();
    const { pending, onError } = make(save);
    pending.mark('en');
    await vi.advanceTimersByTimeAsync(1_999);
    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(save).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(save).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(save).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(600_000);
    expect(save).toHaveBeenCalledTimes(3);
    expect(onError).toHaveBeenCalledTimes(3);
    expect(pending.isPending()).toBe(true);
  });

  it('un reintento que sale bien borra el pendiente y no reintenta más', async () => {
    const save = vi.fn<(locale: string) => Promise<void>>().mockResolvedValue(undefined);
    const { pending } = make(save);
    const listener = vi.fn();
    pending.mark('en');
    pending.subscribe(listener);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(save).toHaveBeenCalledWith('en');
    expect(pending.isPending()).toBe(false);
    expect(localStorage.getItem('locale-pending')).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('retry devuelve true si no hay nada pendiente y false si sigue fallando', async () => {
    const { pending } = make(failing());
    expect(await pending.retry()).toBe(true);
    pending.mark('en');
    expect(await pending.retry()).toBe(false);
    expect(pending.isPending()).toBe(true);
  });

  it('dos retry a la vez comparten un solo guardado', async () => {
    const save = vi.fn<(locale: string) => Promise<void>>().mockResolvedValue(undefined);
    const { pending } = make(save);
    pending.mark('en');
    const results = await Promise.all([pending.retry(), pending.retry()]);
    expect(results).toEqual([true, true]);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('un mark nuevo cancela los reintentos del anterior y conserva el último', async () => {
    const save = failing();
    const { pending } = make(save);
    pending.mark('en');
    await vi.advanceTimersByTimeAsync(1_000);
    pending.mark('es');
    await vi.advanceTimersByTimeAsync(1_000);
    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(save).toHaveBeenCalledWith('es');
    expect(localStorage.getItem('locale-pending')).toBe('es');
  });

  it('un guardado viejo que termina después de un mark nuevo no borra el nuevo', async () => {
    let finish: () => void = () => undefined;
    const save = vi.fn(
      () =>
        new Promise<void>(resolve => {
          finish = resolve;
        })
    );
    const { pending } = make(save);
    pending.mark('en');
    const retrying = pending.retry();
    pending.mark('es');
    finish();
    expect(await retrying).toBe(false);
    expect(pending.getLocale()).toBe('es');
  });

  it('clear borra el pendiente y cancela los reintentos', async () => {
    const save = failing();
    const { pending } = make(save);
    pending.mark('en');
    pending.clear();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(save).not.toHaveBeenCalled();
    expect(pending.isPending()).toBe(false);
    expect(localStorage.getItem('locale-pending')).toBeNull();
  });

  it('clear borra también un pendiente que dejó otra pestaña', () => {
    localStorage.setItem('locale-pending', 'en');
    const { pending } = make();
    localStorage.setItem('locale-pending', 'es');
    pending.clear();
    expect(localStorage.getItem('locale-pending')).toBeNull();
  });

  it('sync se pone al día con lo que dejó otra pestaña', () => {
    const { pending } = make(failing());
    const listener = vi.fn();
    pending.subscribe(listener);
    localStorage.setItem('locale-pending', 'en');
    pending.sync();
    expect(pending.getLocale()).toBe('en');
    localStorage.removeItem('locale-pending');
    pending.sync();
    expect(pending.isPending()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('start reintenta un pendiente guardado y escucha online', async () => {
    localStorage.setItem('locale-pending', 'en');
    const save = vi
      .fn<(locale: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error('x'))
      .mockResolvedValue(undefined);
    const { pending } = make(save);
    pending.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(save).toHaveBeenCalledTimes(1);
    expect(pending.isPending()).toBe(true);
    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(save).toHaveBeenCalledTimes(2);
    expect(pending.isPending()).toBe(false);
  });

  it('start no hace nada sin pendiente y dispose deja de escuchar online', async () => {
    const save = failing();
    const { pending } = make(save);
    pending.start();
    pending.mark('en');
    pending.dispose();
    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(60_000);
    expect(save).not.toHaveBeenCalled();
  });

  it('sin save, un reintento da el pendiente por guardado', async () => {
    const { pending } = make();
    pending.mark('en');
    expect(await pending.retry()).toBe(true);
    expect(pending.isPending()).toBe(false);
  });
});
