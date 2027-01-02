import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  describeStampProblem,
  INITIAL_VERSION,
  isNewer,
  MAX_AHEAD_MS,
  maxVersion,
  nextVersion,
  physicalNow,
} from '../index';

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
    vi.spyOn(performance, 'now').mockReturnValue(1000);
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
    vi.spyOn(performance, 'now').mockReturnValue(1000);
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
  it('acepta la hora de ahora y hasta el límite de adelanto', () => {
    expect(describeStampProblem(physicalNow(), 0)).toBeUndefined();
    expect(describeStampProblem(physicalNow() + MAX_AHEAD_MS - 1000, 5)).toBeUndefined();
  });

  it('rechaza horas y contadores que no son creíbles', () => {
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
