import { Fragment, createElement, useMemo, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { useI18n } from '@hooks/useI18n';
import type { Dictionary, Messages, Part, Translator } from '@lib/i18n';
import { Translate } from '@lib/translate';

type Renderers = Record<string, (value: string) => ReactNode>;

const renderPart = (part: Part, index: number, renderers: Renderers): ReactNode => {
  if (typeof part === 'string') return part;
  const render = renderers[part.name];
  if (!render) return part.value;
  return createElement(Fragment, { key: index }, render(part.value));
};

/**
 * Función de traducción del idioma activo, con las claves prefijadas por su carpeta (`products.header.title`).
 *
 * Repinta al cambiar de idioma. Las claves, las variables y los valores posibles están tipados desde `Register`. `t.rich(clave, datos, renderers)` devuelve un nodo de React y muestra cada `{variable}` con su renderer (una variable sin renderer se inserta como texto). Una variable sin valor se pinta vacía.
 *
 * @example
 * const t = useT();
 * <h1>{t('products.header.title')}</h1>
 * <p>{t.rich('welcome', { name }, { name: value => <strong>{value}</strong> })}</p>
 */
export const useT = <D extends Dictionary = Messages>(): Translator<D> => {
  const i18n = useI18n();
  useSyncExternalStore(i18n.subscribe, i18n.getLocale, i18n.getLocale);
  const dictionary = i18n.getDictionary();

  return useMemo(() => {
    const plain = Translate.translator<D>(dictionary);
    const rich = (key: string, ...args: unknown[]) => {
      const renderers = (args.at(-1) ?? {}) as Renderers;
      const [arg] = args.slice(0, -1);
      const nodes = Translate.parts(dictionary, key, arg).map((part, index) =>
        renderPart(part, index, renderers)
      );
      return createElement(Fragment, null, ...nodes);
    };
    return Object.assign(plain, { rich }) as unknown as Translator<D>;
  }, [dictionary]);
};
