import { describe, expect, it, vi } from 'vitest';
import { SaveQueue } from '../index';

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

describe('SaveQueue', () => {
  it('corre los guardados de uno en uno y en orden', async () => {
    const queue = new SaveQueue();
    const events: string[] = [];
    const task = (name: string, ms: number) => async () => {
      events.push(`inicio ${name}`);
      await sleep(ms);
      events.push(`fin ${name}`);
    };
    await Promise.all([
      queue.run('a', task('a', 20), () => false),
      queue.run('b', task('b', 1), () => false),
    ]);
    expect(events).toEqual(['inicio a', 'fin a', 'inicio b', 'fin b']);
  });

  it('descarta el guardado que espera turno si ya hay una elección más nueva', async () => {
    const queue = new SaveQueue();
    const second = vi.fn(async () => undefined);
    let stale = false;
    const first = queue.run(
      'a',
      () => sleep(10),
      () => false
    );
    const waiting = queue.run('b', second, () => stale);
    stale = true;
    await first;
    expect(await waiting).toBe(false);
    expect(second).not.toHaveBeenCalled();
  });

  it('el mismo guardado que espera o corre no se repite', async () => {
    const queue = new SaveQueue();
    const task = vi.fn(() => sleep(10));
    const first = queue.run('en', task, () => false);
    const again = queue.run('en', task, () => false);
    expect(await Promise.all([first, again])).toEqual([true, true]);
    expect(task).toHaveBeenCalledTimes(1);
    await queue.run('en', task, () => false);
    expect(task).toHaveBeenCalledTimes(2);
  });

  it('un guardado que falla rechaza y no impide el siguiente', async () => {
    const queue = new SaveQueue();
    const failing = queue.run(
      'a',
      () => Promise.reject(new Error('x')),
      () => false
    );
    const next = queue.run(
      'b',
      async () => undefined,
      () => false
    );
    await expect(failing).rejects.toThrow('x');
    expect(await next).toBe(true);
  });

  it('isBusy y onIdle reflejan los guardados esperando o en curso', async () => {
    const queue = new SaveQueue();
    const idle = vi.fn();
    queue.onIdle(idle);
    expect(queue.isBusy()).toBe(false);
    let finish: () => void = () => undefined;
    const running = queue.run(
      'a',
      () => new Promise<void>(done => (finish = done)),
      () => false
    );
    expect(queue.isBusy()).toBe(true);
    await sleep(0);
    finish();
    await running;
    await Promise.resolve();
    expect(queue.isBusy()).toBe(false);
    expect(idle).toHaveBeenCalledTimes(1);
  });
});
