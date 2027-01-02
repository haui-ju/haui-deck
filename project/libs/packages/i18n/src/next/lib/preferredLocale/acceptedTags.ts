const weightOf = (params: string[]): number => {
  const param = params.map(item => item.trim()).find(item => item.toLowerCase().startsWith('q='));
  if (!param) return 1;
  const text = param.slice(2).trim();
  if (!/^\d+(\.\d+)?$/.test(text)) return 0;
  return Number(text);
};

/**
 * Etiquetas de idioma de una cabecera `Accept-Language`, de mayor a menor peso; ignora las de `q=0` y las de `q` no numérico.
 *
 * @param header - `string | null | undefined`. El valor de la cabecera.
 * @returns `string[]`. Las etiquetas (`en-US`, `es`) ordenadas por preferencia.
 *
 * @example
 * acceptedTags('fr, en;q=0.8, es;q=0.5'); // ['fr', 'en', 'es']
 */
export const acceptedTags = (header: string | null | undefined): string[] => {
  const weighted = (header ?? '')
    .split(',')
    .map(part => part.split(';'))
    .map(([tag, ...params]) => ({ tag: tag.trim(), q: weightOf(params) }))
    .filter(item => item.tag && item.q > 0);
  return weighted.sort((a, b) => b.q - a.q).map(item => item.tag);
};
