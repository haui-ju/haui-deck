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

  it('la hora sale de Date.now y nunca baja aunque el reloj del sistema retroceda', () => {
    const clock = new LocaleClock('a');
    const first = clock.tick();
    vi.setSystemTime(Date.now() - 3_600_000);
    const second = clock.tick();
    expect(second.wall).toBe(first.wall);
    expect(LocaleClock.compare(second, first)).toBeGreaterThan(0);
  });

  it('tras un salto hacia adelante del reloj del sistema, sigue aceptando mensajes de pestañas que ya lo vieron y rechaza los que pasan del tope relativo', () => {
    const clock = new LocaleClock('a');
    const ahead = Date.now() + 50_000;
    clock.take(version(ahead, 0, 'b'));
    vi.setSystemTime(Date.now() - 3_600_000);
    expect(clock.accepts(version(ahead + 59_000, 0, 'c'))).toBeDefined();
    expect(clock.accepts(version(ahead + 61_000, 0, 'c'))).toBeUndefined();
  });

  it('un salto del reloj no hace que una pestaña rechace a otra que quedó en el tope previo', () => {
    const clock = new LocaleClock('a');
    const high = Date.now() + 59_000;
    clock.take(version(high, 0, 'b'));
    vi.setSystemTime(Date.now() + 10_000);
    expect(clock.accepts(version(high + 1, 0, 'c'))).toBeDefined();
  });

  it('con el contador al máximo, tick pasa a wall + 1 con contador 0 y la versión es válida', () => {
    const clock = new LocaleClock('a');
    const wall = Date.now();
    clock.take(version(wall, Number.MAX_SAFE_INTEGER, 'b'));
    const next = clock.tick();
    expect(next).toEqual(version(wall + 1, 0, 'a'));
    expect(LocaleClock.parse(next)).toBeDefined();
    expect(LocaleClock.compare(next, version(wall, Number.MAX_SAFE_INTEGER, 'b'))).toBeGreaterThan(
      0
    );
  });

  it.each([
    ['vacío', ''],
    ['de más de 64 caracteres', 'x'.repeat(65)],
    ['que no es texto', 5 as unknown as string],
  ])('rechaza construir con un id %s', (_name, tab) => {
    expect(() => new LocaleClock(tab)).toThrow(RangeError);
  });

  it('acepta un id de exactamente 64 caracteres', () => {
    const tab = 'x'.repeat(64);
    expect(new LocaleClock(tab).tick().tab).toBe(tab);
  });

  it('no crea el id aleatorio al construir, solo al usarlo por primera vez', () => {
    const uuid = vi.spyOn(globalThis.crypto, 'randomUUID');
    const clock = new LocaleClock();
    expect(uuid).not.toHaveBeenCalled();
    const { tab } = clock.tick();
    expect(uuid).toHaveBeenCalledTimes(1);
    expect(clock.tab).toBe(tab);
    expect(uuid).toHaveBeenCalledTimes(1);
  });
});
