import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INITIAL_VERSION, isNewer, maxVersion, nextVersion, physicalNow } from '../index';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('isNewer', () => {
  it('compara hora, luego contador y luego pestaña', () => {
    expect(isNewer({ wall: 2, counter: 0, tab: 'a' }, { wall: 1, counter: 9, tab: 'z' })).toBe(
      true
    );
    expect(isNewer({ wall: 1, counter: 2, tab: 'a' }, { wall: 1, counter: 1, tab: 'z' })).toBe(
      true
    );
    expect(isNewer({ wall: 1, counter: 1, tab: 'b' }, { wall: 1, counter: 1, tab: 'a' })).toBe(
      true
    );
    expect(isNewer({ wall: 1, counter: 1, tab: 'a' }, { wall: 1, counter: 1, tab: 'a' })).toBe(
      false
    );
  });

  it('un reinicio gana a una escritura con la misma hora, sin importar el contador', () => {
    expect(isNewer({ wall: 1, counter: 0, tab: '~a' }, { wall: 1, counter: 50, tab: 'z' })).toBe(
      true
    );
    expect(isNewer({ wall: 1, counter: 50, tab: 'z' }, { wall: 1, counter: 0, tab: '~a' })).toBe(
      false
    );
  });

  it('una hora mayor le gana a un reinicio', () => {
    expect(isNewer({ wall: 2, counter: 0, tab: 'z' }, { wall: 1, counter: 0, tab: '~a' })).toBe(
      true
    );
  });
});

describe('nextVersion', () => {
  it('una ráfaga en el mismo milisegundo sube el contador y no la hora', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_800_000_000_000);
    let seen = INITIAL_VERSION;
    const walls = new Set<number>();
    for (let index = 0; index < 50; index += 1) {
      seen = nextVersion(seen, 'a', false);
      walls.add(seen.wall);
    }
    expect(walls.size).toBe(1);
    expect(seen.counter).toBe(49);
  });

  it('con hora física mayor reinicia el contador', () => {
    const seen = { wall: physicalNow() - 10_000, counter: 7, tab: 'a' };
    const next = nextVersion(seen, 'b', false);
    expect(next.counter).toBe(0);
    expect(isNewer(next, seen)).toBe(true);
  });

  it('una escritura siempre le gana a lo visto, incluso a un reinicio de la misma hora', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_800_000_000_000);
    const reset = nextVersion(INITIAL_VERSION, 'a', true);
    const write = nextVersion(reset, 'b', false);
    expect(reset.tab).toBe('~a');
    expect(isNewer(write, reset)).toBe(true);
  });

  it('un contador al límite pasa a la hora siguiente', () => {
    const seen = { wall: physicalNow() + 1000, counter: Number.MAX_SAFE_INTEGER, tab: 'a' };
    const next = nextVersion(seen, 'b', false);
    expect(isNewer(next, seen)).toBe(true);
    expect(Number.isSafeInteger(next.counter)).toBe(true);
  });
});

describe('describeStampProblem', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('acepta la hora de ahora y hasta el límite de adelanto', async () => {
    const { describeStampProblem, physicalNow, MAX_AHEAD_MS } = await import('../index');
    expect(describeStampProblem(physicalNow(), 0)).toBeUndefined();
    expect(describeStampProblem(physicalNow() + MAX_AHEAD_MS - 1000, 5)).toBeUndefined();
  });

  it('rechaza horas y contadores que no son creíbles', async () => {
    const { describeStampProblem, physicalNow, MAX_AHEAD_MS } = await import('../index');
    for (const wall of [
      1e308,
      2 ** 53,
      -1,
      0.5,
      Number.NaN,
      '1',
      null,
      physicalNow() + 2 * MAX_AHEAD_MS,
    ]) {
      expect(describeStampProblem(wall, 0)).toBeTypeOf('string');
    }
    for (const counter of [-1, 1.5, 2 ** 53, Number.NaN, '0', undefined]) {
      expect(describeStampProblem(physicalNow(), counter)).toBeTypeOf('string');
    }
  });
});

describe('maxVersion', () => {
  it('devuelve la mayor', () => {
    const big = { wall: 5, counter: 0, tab: 'a' };
    expect(maxVersion(INITIAL_VERSION, big)).toBe(big);
    expect(maxVersion(big, INITIAL_VERSION)).toBe(big);
  });
});

describe('reloj físico y cota relativa (ronda 3)', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('la hora física es Date.now (sigue al reloj del sistema, no a performance.now)', async () => {
    const { physicalNow } = await import('../index');
    vi.spyOn(Date, 'now').mockReturnValue(1_900_000_000_123);
    vi.spyOn(performance, 'now').mockReturnValue(5);
    expect(physicalNow()).toBe(1_900_000_000_123);
  });

  it('tras un salto del sistema hacia atrás acepta hasta 60 s por encima de lo ya aceptado', async () => {
    const { describeStampProblem, noteAcceptedWall, MAX_AHEAD_MS } = await import('../index');
    const spy = vi.spyOn(Date, 'now').mockReturnValue(1_900_000_000_000);
    noteAcceptedWall(1_900_000_000_000);
    spy.mockReturnValue(1_900_000_000_000 - 600_000);
    expect(describeStampProblem(1_900_000_000_000 + 10, 0)).toBeUndefined();
    expect(describeStampProblem(1_900_000_000_000 + MAX_AHEAD_MS, 0)).toBeUndefined();
    expect(describeStampProblem(1_900_000_000_000 + MAX_AHEAD_MS + 1, 0)).toBeTypeOf('string');
  });

  it('un mensaje aceptado solo sube la cota 60 s', async () => {
    const { describeStampProblem, noteAcceptedWall, physicalNow, MAX_AHEAD_MS } =
      await import('../index');
    vi.spyOn(Date, 'now').mockReturnValue(1_900_000_000_000);
    const far = physicalNow() + MAX_AHEAD_MS;
    expect(describeStampProblem(far, 0)).toBeUndefined();
    expect(describeStampProblem(far + 1, 0)).toBeTypeOf('string');
    noteAcceptedWall(far);
    expect(describeStampProblem(far + MAX_AHEAD_MS, 0)).toBeUndefined();
    expect(describeStampProblem(far + MAX_AHEAD_MS + 1, 0)).toBeTypeOf('string');
  });

  it('describeTabProblem rechaza una pestaña de más de 64 caracteres o que no es texto', async () => {
    const { describeTabProblem } = await import('../index');
    expect(describeTabProblem('a'.repeat(64))).toBeUndefined();
    expect(describeTabProblem('a'.repeat(65))).toBeTypeOf('string');
    expect(describeTabProblem(7)).toBeTypeOf('string');
  });
});
