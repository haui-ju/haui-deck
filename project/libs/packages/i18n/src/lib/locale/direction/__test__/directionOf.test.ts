import { describe, expect, it } from 'vitest';
import { directionOf } from '../index';

describe('directionOf', () => {
  it.each(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb', 'ar-EG', 'AR'])(
    '%s es rtl',
    locale => {
      expect(directionOf(locale)).toBe('rtl');
    }
  );

  it.each(['es', 'en', 'ja', 'zh', 'pt-BR', 'zh-Hans'])('%s es ltr', locale => {
    expect(directionOf(locale)).toBe('ltr');
  });

  it('la subetiqueta de escritura manda sobre el idioma', () => {
    expect(directionOf('ku-Arab')).toBe('rtl');
    expect(directionOf('pa-Arab')).toBe('rtl');
    expect(directionOf('sd-Deva')).toBe('ltr');
    expect(directionOf('ar-Latn')).toBe('ltr');
  });
});
