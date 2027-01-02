import { Fragment, createElement } from 'react';
import type { ReactNode } from 'react';
import type { Dictionary, Part, Translator } from '@typings/i18n.type';
import { Translate } from '@lib/translation/translate';

type Renderers = Record<string, (value: string) => ReactNode>;

const renderersOf = (value: unknown): Renderers => {
  if (typeof value === 'object' && value !== null) return value as Renderers;
  return {};
};

const renderPart = (part: Part, index: number, renderers: Renderers): ReactNode => {
  if (typeof part === 'string') return part;
  const render = renderers[part.name];
  if (!Object.hasOwn(renderers, part.name) || typeof render !== 'function') return part.value;
  return createElement(Fragment, { key: index }, render(part.value));
};

/**
 * Función de traducción de un diccionario con `t.rich` (muestra cada `{variable}` con su renderer).
 *
 * @param dictionary - `Dictionary`. El diccionario ya unido del idioma activo.
 * @param onMissing - `(key: string) => void`. Opcional: se llama con la clave que no existe en el diccionario.
 * @param locale - `string`. Opcional: el idioma del diccionario, para las categorías de plural.
 * @param onInvalidRule - `(key: string, caseKey: string) => void`. Opcional: se llama con la clave de un caso que parece una regla (`=>5`) pero no se reconoce.
 */
export const richTranslator = <D extends Dictionary>(
  dictionary: D,
  onMissing?: (key: string) => void,
  locale?: string,
  onInvalidRule?: (key: string, caseKey: string) => void
): Translator<D> => {
  const plain = Translate.translator<D>(dictionary, onMissing, locale, onInvalidRule);
  const rich = (key: string, ...args: unknown[]) => {
    const renderers = renderersOf(args.at(-1));
    const [arg] = args.slice(0, -1);
    const nodes = Translate.parts(dictionary, key, arg, onMissing, locale, onInvalidRule).map(
      (part, index) => renderPart(part, index, renderers)
    );
    return createElement(Fragment, null, ...nodes);
  };
  return Object.assign(plain, { rich }) as unknown as Translator<D>;
};
