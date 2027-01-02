import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleClock } from '../index';

const now = () => Math.floor(performance.timeOrigin + performance.now());

const version = (wall: number, counter = 0, tab = 'x') => ({ wall, counter, tab });

describe('LocaleClock', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('cada elección propia supera a la anterior, también dentro del mismo milisegundo', () => {
    const clock = new LocaleClock('a');
    const first = clock.tick();
    const second = clock.tick();
    const third = clock.tick();
    expect(LocaleClock.compare(second, first)).toBeGreaterThan(0);
    expect(LocaleClock.compare(third, second)).toBeGreaterThan(0);
    expect(second.wall).toBe(first.wall);
    expect(second.counter).toBe(first.counter + 1);
  });

  it('el contador vuelve a 0 cuando avanza el milisegundo', () => {
    const clock = new LocaleClock('a');
    clock.tick();
    clock.tick();
    vi.advanceTimersByTime(5);
    expect(clock.tick().counter).toBe(0);
  });

  it('una pestaña que nunca eligió responde la versión cero con su id', () => {
    expect(new LocaleClock('a').version()).toEqual(version(0, 0, 'a'));
  });

  it('solo acepta versiones mayores y, tras aceptar una, sus propias elecciones la superan', () => {
    const clock = new LocaleClock('a');
    clock.tick();
    expect(clock.accepts(version(1, 0, 'b'))).toBeUndefined();
    const future = version(now() + 30_000, 2, 'b');
    const accepted = clock.accepts(future);
    expect(accepted).toEqual(future);
    clock.take(accepted as never);
    expect(clock.accepts(future)).toBeUndefined();
    expect(LocaleClock.compare(clock.tick(), future)).toBeGreaterThan(0);
  });

  it('desempata por el id de la pestaña cuando hora y contador coinciden', () => {
    const clock = new LocaleClock('m');
    clock.take(version(10, 0, 'm'));
    expect(clock.accepts(version(10, 0, 'n'))).toBeDefined();
    expect(clock.accepts(version(10, 0, 'a'))).toBeUndefined();
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['un texto', '1'],
    ['wall decimal', version(1.5)],
    ['wall negativo', version(-1)],
    ['wall NaN', version(Number.NaN)],
    ['wall infinito', version(Infinity)],
    ['wall en el futuro lejano', version(now() + 120_000)],
    ['wall fuera de enteros seguros', version(2 ** 60)],
    ['counter negativo', version(1, -1)],
    ['counter decimal', version(1, 0.2)],
    ['tab vacío', version(1, 0, '')],
    ['tab que no es texto', { wall: 1, counter: 0, tab: 5 }],
    ['tab de más de 64 caracteres', version(1, 0, 'x'.repeat(65))],
  ])('rechaza una versión inválida: %s', (_name, value) => {
    expect(LocaleClock.parse(value)).toBeUndefined();
    expect(new LocaleClock('a').accepts(value)).toBeUndefined();
  });

  it('admite el borde: hora actual más 60 000 ms y la versión cero', () => {
    expect(LocaleClock.parse(version(now() + 60_000))).toBeDefined();
    expect(LocaleClock.parse(version(0))).toBeDefined();
  });
});
