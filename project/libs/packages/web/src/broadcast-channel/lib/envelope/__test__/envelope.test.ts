import { describe, expect, it } from 'vitest';
import { createEnvelope, createId, isEnvelope, getTabId } from '../index';

describe('envelope', () => {
  it('createId devuelve ids distintos', () => {
    expect(createId()).not.toBe(createId());
  });

  it('createEnvelope lleva el id de la pestaña y conserva el id dado', () => {
    const envelope = createEnvelope('message', { items: 1 }, 'abc');
    expect(envelope).toEqual({ kind: 'message', id: 'abc', from: getTabId(), data: { items: 1 } });
  });

  it('createEnvelope crea un id si falta', () => {
    expect(createEnvelope('ask', undefined).id).toMatch(/\w+/);
  });

  it('isEnvelope acepta un sobre, incluso con data undefined', () => {
    expect(isEnvelope(createEnvelope('ask', undefined))).toBe(true);
  });

  it('isEnvelope rechaza lo ajeno', () => {
    expect(isEnvelope(null)).toBe(false);
    expect(isEnvelope('texto')).toBe(false);
    expect(isEnvelope({ items: 3 })).toBe(false);
    expect(isEnvelope({ kind: 'otro', id: 'a', from: 'b', data: 1 })).toBe(false);
    expect(isEnvelope({ kind: 'message', id: 1, from: 'b', data: 1 })).toBe(false);
    expect(isEnvelope({ kind: 'message', id: 'a', from: 'b' })).toBe(false);
  });
});
