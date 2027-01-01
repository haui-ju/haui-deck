import { Fragment, createElement } from 'react';
import type { ReactNode } from 'react';
import type { Dictionary, Part, Translator } from '../i18n/i18n.type';
import { Translate } from '../translate';

type Renderers = Record<string, (value: string) => ReactNode>;

const renderPart = (part: Part, index: number, renderers: Renderers): ReactNode => {
  if (typeof part === 'string') return part;
  const render = renderers[part.name];
  if (!render) return part.value;
  return createElement(Fragment, { key: index }, render(part.value));
};

/**
 * Función de traducción de un diccionario con `t.rich` (muestra cada `{variable}` con su renderer).
 *
 * @param dictionary - `Dictionary`. El diccionario ya unido del idioma activo.
 * @param onMissing - `(key: string) => void`. Opcional: se llama con la clave que no existe en el diccionario.
 */
export const richTranslator = <D extends Dictionary>(
  dictionary: D,
  onMissing?: (key: string) => void
): Translator<D> => {
  const plain = Translate.translator<D>(dictionary, onMissing);
  const rich = (key: string, ...args: unknown[]) => {
    const renderers = (args.at(-1) ?? {}) as Renderers;
    const [arg] = args.slice(0, -1);
    const nodes = Translate.parts(dictionary, key, arg, onMissing).map((part, index) =>
      renderPart(part, index, renderers)
    );
    return createElement(Fragment, null, ...nodes);
  };
  return Object.assign(plain, { rich }) as unknown as Translator<D>;
};
