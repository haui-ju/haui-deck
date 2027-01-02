import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LatestNavigation } from '../index';

describe('LatestNavigation', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const setup = () => {
    const run = vi.fn();
    const navigation = new LatestNavigation();
    navigation.attach(run);
    navigation.settle('es');
    return { run, navigation };
  };

  it('navega tras una espera corta si no hay nada en vuelo', () => {
    const { run, navigation } = setup();
    navigation.request('en');
    expect(run).not.toHaveBeenCalled();
    vi.advanceTimersByTime(150);
    expect(run).toHaveBeenCalledExactlyOnceWith('en');
  });

  it('una ráfaga es una sola navegación al último idioma', () => {
    const { run, navigation } = setup();
    for (const locale of ['en', 'es', 'en', 'es', 'en']) {
      navigation.request(locale);
      vi.advanceTimersByTime(40);
    }
    vi.advanceTimersByTime(150);
    expect(run).toHaveBeenCalledExactlyOnceWith('en');
    navigation.settle('en');
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('con una navegación en vuelo solo recuerda el último y al confirmarse navega a él', () => {
    const { run, navigation } = setup();
    navigation.request('en');
    vi.advanceTimersByTime(150);
    navigation.request('fr');
    navigation.request('es');
    vi.advanceTimersByTime(1_000);
    expect(run).toHaveBeenCalledTimes(1);
    navigation.settle('en');
    expect(run).toHaveBeenNthCalledWith(2, 'es');
    navigation.settle('es');
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('pedir el idioma que ya se muestra no navega ni bloquea', () => {
    const { run, navigation } = setup();
    navigation.request('es');
    vi.advanceTimersByTime(150);
    expect(run).not.toHaveBeenCalled();
    navigation.request('en');
    vi.advanceTimersByTime(150);
    expect(run).toHaveBeenCalledExactlyOnceWith('en');
  });

  it('deja de esperar una navegación que no se confirma', () => {
    const { run, navigation } = setup();
    navigation.request('en');
    vi.advanceTimersByTime(150);
    navigation.request('fr');
    vi.advanceTimersByTime(5_000);
    navigation.request('de');
    vi.advanceTimersByTime(150);
    expect(run).toHaveBeenLastCalledWith('de');
  });
});
