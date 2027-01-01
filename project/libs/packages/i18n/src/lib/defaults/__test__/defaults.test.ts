import { describe, expect, it } from 'vitest';
import {
  DEFAULT_COOKIE_NAME,
  DEFAULT_LOAD_TIMEOUT,
  DEFAULT_MAX_AGE,
  DEFAULT_RESOLVE_TIMEOUT,
} from '../index';

describe('defaults', () => {
  it('todo está en milisegundos', () => {
    expect(DEFAULT_RESOLVE_TIMEOUT).toBe(1_500);
    expect(DEFAULT_LOAD_TIMEOUT).toBe(5_000);
    expect(DEFAULT_MAX_AGE).toBe(365 * 24 * 60 * 60 * 1000);
    expect(DEFAULT_COOKIE_NAME).toBe('locale');
  });
});
