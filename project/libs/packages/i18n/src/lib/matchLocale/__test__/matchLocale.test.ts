import { describe, expect, it } from 'vitest';
import { matchLocale } from '../index';

describe('matchLocale', () => {
  it('prefiere la coincidencia exacta sin mayúsculas', () => {
    expect(matchLocale(['pt', 'pt-BR'], 'pt-br')).toBe('pt-BR');
    expect(matchLocale(['es', 'en'], 'EN')).toBe('en');
  });

  it('prefiere la región o la escritura antes que el primer idioma igual', () => {
    expect(matchLocale(['zh-CN', 'zh-TW'], 'zh-Hant-TW')).toBe('zh-TW');
    expect(matchLocale(['zh-Hans', 'zh-Hant'], 'zh-Hant-TW')).toBe('zh-Hant');
  });

  it('cae al idioma base, y prefiere el idioma sin región', () => {
    expect(matchLocale(['pt-BR', 'pt'], 'pt-PT')).toBe('pt');
    expect(matchLocale(['es', 'en-GB'], 'en-US')).toBe('en-GB');
  });

  it('acepta guion bajo y espacios', () => {
    expect(matchLocale(['es', 'en'], ' en_US ')).toBe('en');
  });

  it('ignora lo que no es texto o está vacío', () => {
    expect(matchLocale(['es', 'en'], 42)).toBeUndefined();
    expect(matchLocale(['es', 'en'], null)).toBeUndefined();
    expect(matchLocale(['es', 'en'], '')).toBeUndefined();
    expect(matchLocale(['es', 'en'], 'de')).toBeUndefined();
  });
});
