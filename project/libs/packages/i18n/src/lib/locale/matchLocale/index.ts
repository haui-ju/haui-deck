import type { Locale } from '@typings/i18n.type';

interface Tag {
  language: string;
  script?: string;
  region?: string;
}

const parse = (value: string): Tag => {
  const [language, ...rest] = value.toLowerCase().replaceAll('_', '-').split('-');
  return {
    language,
    script: rest.find(part => /^[a-z]{4}$/.test(part)),
    region: rest.find(part => /^([a-z]{2}|\d{3})$/.test(part)),
  };
};

const closer = (candidates: readonly Locale[], wanted: Tag): Locale | undefined => {
  return candidates.find(locale => {
    const tag = parse(locale);
    if (wanted.region && tag.region === wanted.region) return true;
    return Boolean(wanted.script) && tag.script === wanted.script;
  });
};

/**
 * Busca entre `locales` el que coincide con una etiqueta de idioma del navegador. Prefiere la coincidencia exacta (sin mayúsculas, `en-us` da `en-US`), luego la del mismo idioma con la misma escritura o región (`zh-Hant-TW` da `zh-TW` antes que `zh-CN`) y al final el idioma base (`pt-PT` da `pt`, y si no existe, el primer `pt-*`). Un valor que no es texto o está vacío no coincide.
 *
 * @param locales - `readonly Locale[]`. Los idiomas disponibles.
 * @param tag - `string`. Etiqueta como `en-US`; si no es texto devuelve `undefined`.
 */
export const matchLocale = (locales: readonly Locale[], tag: unknown): Locale | undefined => {
  if (typeof tag !== 'string') return undefined;
  const lower = tag.trim().toLowerCase().replaceAll('_', '-');
  if (!lower) return undefined;
  const exact = locales.find(locale => locale.toLowerCase() === lower);
  if (exact) return exact;
  const wanted = parse(lower);
  const sameLanguage = locales.filter(locale => parse(locale).language === wanted.language);
  const near = closer(sameLanguage, wanted);
  if (near) return near;
  return sameLanguage.find(locale => locale.toLowerCase() === wanted.language) ?? sameLanguage[0];
};
