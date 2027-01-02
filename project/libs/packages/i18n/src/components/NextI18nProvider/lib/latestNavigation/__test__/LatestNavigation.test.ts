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

  it('al confirmarse en plena ráfaga espera la calma y no persigue un idioma intermedio', () => {
    const run = vi.fn();
    const navigation = new LatestNavigation(0, 1_500, 2);
    navigation.attach(run);
    navigation.settle('es');
    navigation.request('en');
    expect(run).toHaveBeenCalledExactlyOnceWith('en');
    vi.advanceTimersByTime(20);
    navigation.request('es');
    vi.advanceTimersByTime(10);
    navigation.request('en');
    vi.advanceTimersByTime(10);
    navigation.request('es');
    navigation.settle('en');
    expect(run).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(30);
    navigation.request('en');
    vi.advanceTimersByTime(500);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('sin nada en vuelo una elección pegada a la anterior espera la calma y no lanza un idioma intermedio', () => {
    const run = vi.fn();
    const navigation = new LatestNavigation(0);
    navigation.attach(run);
    navigation.settle('es');
    navigation.request('en');
    vi.advanceTimersByTime(30);
    navigation.settle('en');
    vi.advanceTimersByTime(20);
    navigation.request('es');
    vi.advanceTimersByTime(20);
    navigation.request('en');
    vi.advanceTimersByTime(500);
    expect(run).toHaveBeenCalledExactlyOnceWith('en');
  });

  it('al confirmarse tras la calma persigue el último idioma pedido', () => {
    const run = vi.fn();
    const navigation = new LatestNavigation(0);
    navigation.attach(run);
    navigation.settle('es');
    navigation.request('en');
    vi.advanceTimersByTime(20);
    navigation.request('es');
    navigation.settle('en');
    expect(run).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(99);
    expect(run).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    expect(run).toHaveBeenNthCalledWith(2, 'es');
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

  describe('sin espera y con reintentos (refresco del modo cookie)', () => {
    const refreshing = () => {
      const run = vi.fn();
      const navigation = new LatestNavigation(0, 1_500, 2);
      navigation.attach(run);
      navigation.settle('es');
      return { run, navigation };
    };

    it('el primero sale enseguida y el resto se juntan mientras está en vuelo', () => {
      const { run, navigation } = refreshing();
      for (const locale of ['en', 'es', 'en']) navigation.request(locale);
      expect(run).toHaveBeenCalledExactlyOnceWith('en');
      navigation.settle('en');
      expect(run).toHaveBeenCalledTimes(1);
    });

    it('si el refresco termina sin cambiar el idioma mostrado, repite hasta el último pedido', () => {
      const { run, navigation } = refreshing();
      navigation.request('en');
      vi.advanceTimersByTime(1_500);
      expect(run).toHaveBeenCalledTimes(2);
      vi.advanceTimersByTime(1_500);
      expect(run).toHaveBeenCalledTimes(3);
      vi.advanceTimersByTime(1_500);
      expect(run).toHaveBeenCalledTimes(3);
    });

    it('no repite si lo mostrado ya es lo último pedido', () => {
      const { run, navigation } = refreshing();
      navigation.request('en');
      navigation.request('es');
      vi.advanceTimersByTime(1_500);
      expect(run).toHaveBeenCalledTimes(1);
    });
  });
});
