const NOINDEX = 'meta[name="robots"][content*="noindex"]';

const entryOf = () => {
  const [entry] = globalThis.performance?.getEntriesByType?.('navigation') ?? [];
  return entry as PerformanceNavigationTiming | undefined;
};

/**
 * Dice si la página actual es un 404: la carga inicial respondió 404 o la página trae `<meta name="robots" content="noindex">`, que Next pone en su página de no encontrado. Sin navegador devuelve `false`.
 *
 * @returns `boolean`. `true` si la página actual parece un 404.
 *
 * @example
 * if (!notFoundPage()) persistence.write(locale);
 */
export const notFoundPage = (): boolean => {
  if (!globalThis.document) return false;
  const entry = entryOf();
  if (entry?.responseStatus === 404 && entry.name === globalThis.location?.href) return true;
  return globalThis.document.querySelector(NOINDEX) !== null;
};
