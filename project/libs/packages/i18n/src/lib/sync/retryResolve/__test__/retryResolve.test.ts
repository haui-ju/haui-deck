import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Outcome } from '@lib/sync/withTimeout';
import { retryResolve } from '../index';

const failed: Outcome = { kind: 'error', error: new Error('x') };
const answered = (value: unknown): Outcome => ({ kind: 'value', value });

const setup = (outcomes: Outcome[], extra: { alive?: () => boolean; first?: boolean } = {}) => {
  const queue = [...outcomes];
  const query = vi.fn(async () => queue.shift() ?? failed);
  const onAnswer = vi.fn();
  const onFailure = vi.fn();
  let first: Promise<Outcome> | undefined;
  if (extra.first) first = Promise.resolve(queue.shift() ?? failed);
  const done = retryResolve({
    first,
    query,
    delays: [1_000, 3_000],
    alive: extra.alive ?? (() => true),
    onAnswer,
    onFailure,
  });
  return { query, onAnswer, onFailure, done };
};

describe('retryResolve', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sin first espera 1 s y luego 3 s antes de cada consulta', async () => {
    const { query, onAnswer, onFailure, done } = setup([failed, answered('en')]);
    await vi.advanceTimersByTimeAsync(999);
    expect(query).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(query).toHaveBeenCalledTimes(1);
    expect(onFailure).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(3_000);
    await done;
    expect(query).toHaveBeenCalledTimes(2);
    expect(onAnswer).toHaveBeenCalledWith('en');
  });

  it('con first usa su resultado y, si falló, no lo avisa: reintenta a 1 s', async () => {
    const { query, onAnswer, onFailure, done } = setup([failed, answered('en')], { first: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(onFailure).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1_000);
    await done;
    expect(query).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith('en');
  });

  it('si first responde no reintenta', async () => {
    const { query, onAnswer, done } = setup([answered('en')], { first: true });
    await done;
    expect(onAnswer).toHaveBeenCalledWith('en');
    expect(query).not.toHaveBeenCalled();
  });

  it('una respuesta sin idioma también detiene los reintentos', async () => {
    const { query, onAnswer, done } = setup([answered(null)]);
    await vi.advanceTimersByTimeAsync(1_000);
    await done;
    expect(onAnswer).toHaveBeenCalledWith(null);
    expect(query).toHaveBeenCalledTimes(1);
  });

  it('se rinde tras los dos reintentos', async () => {
    const { query, onFailure, onAnswer, done } = setup([failed, failed, failed]);
    await vi.advanceTimersByTimeAsync(10_000);
    await done;
    expect(query).toHaveBeenCalledTimes(2);
    expect(onFailure).toHaveBeenCalledTimes(2);
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('se detiene si alive deja de ser true', async () => {
    let alive = true;
    const { query, onAnswer, done } = setup([answered('en')], { alive: () => alive });
    alive = false;
    await vi.advanceTimersByTimeAsync(5_000);
    await done;
    expect(query).not.toHaveBeenCalled();
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('descarta una respuesta que llega cuando alive ya es false', async () => {
    let alive = true;
    const query = vi.fn(async () => {
      alive = false;
      return answered('en');
    });
    const onAnswer = vi.fn();
    const done = retryResolve({
      query,
      delays: [1_000],
      alive: () => alive,
      onAnswer,
      onFailure: vi.fn(),
    });
    await vi.advanceTimersByTimeAsync(1_000);
    await done;
    expect(onAnswer).not.toHaveBeenCalled();
  });
});
