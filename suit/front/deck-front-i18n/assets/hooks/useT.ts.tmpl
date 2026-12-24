import {
  Fragment,
  createElement,
  useEffect,
  useMemo,
  useReducer,
  useSyncExternalStore,
} from 'react';
import type { ReactNode } from 'react';
import { I18n } from '@lib/i18n';
import type { Bundle, Dictionary, Part, Translator } from '@lib/i18n';

type Renderers = Record<string, (value: string) => ReactNode>;

const renderPart = (part: Part, index: number, renderers: Renderers): ReactNode => {
  if (typeof part === 'string') return part;
  const render = renderers[part.name];
  if (!render) return part.value;
  return createElement(Fragment, { key: index }, render(part.value));
};

/**
 * Función de traducción del idioma activo para un diccionario (`i18n` de su ámbito).
 *
 * Carga el idioma activo si aún no está en memoria y repinta al cambiar de idioma. Las claves, las variables y los valores posibles están tipados desde el diccionario principal. `t.rich(clave, datos, renderers)` devuelve un nodo de React y muestra cada `{variable}` con su renderer (una variable sin renderer se inserta como texto).
 *
 * @param bundle - `Bundle`. El `i18n` generado en la carpeta `i18n/` del ámbito.
 *
 * @example
 * const t = useT(i18n);
 * <h1>{t('title')}</h1>
 * <p>{t.rich('welcome', { name }, { name: value => <strong>{value}</strong> })}</p>
 */
export const useT = <D extends Dictionary>(bundle: Bundle<D>): Translator<D> => {
  const locale = useSyncExternalStore(I18n.subscribe, I18n.getLocale, I18n.getLocale);
  const [, refresh] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    void bundle.load(locale).then(() => refresh());
  }, [bundle, locale]);

  const dictionary = bundle.get(locale);
  return useMemo(() => {
    const plain = I18n.translator<D>(dictionary);
    const rich = (key: string, ...args: unknown[]) => {
      const renderers = (args.at(-1) ?? {}) as Renderers;
      const [arg] = args.slice(0, -1);
      const nodes = I18n.parts(dictionary, key, arg).map((part, index) =>
        renderPart(part, index, renderers)
      );
      return createElement(Fragment, null, ...nodes);
    };
    return Object.assign(plain, { rich }) as unknown as Translator<D>;
  }, [dictionary]);
};
