import type { ReactNode } from 'react';
import type { Dictionary, Translator } from '@typings/i18n.type';

type Call = (key: string, ...args: unknown[]) => unknown;

/**
 * Traductor con claves relativas a un ámbito: antepone el prefijo del ámbito a cada clave y delega en el traductor completo.
 *
 * El ámbito `''` no antepone nada. No copia el diccionario: el plano del idioma activo no distingue los límites de cada ámbito.
 *
 * @param translator - `Translator<Dictionary>`. El traductor del diccionario completo (con `t.rich`).
 * @param scope - `string`. El ámbito (`products`, `billing.invoices`, o `''` para el raíz).
 * @returns `Translator<D>`. `t` y `t.rich` con las claves relativas al ámbito.
 *
 * @example
 * const t = scopedTranslator<typeof products>(richTranslator(dictionary), 'products');
 * t('header.title');
 */
export const scopedTranslator = <D extends Dictionary>(
  translator: Translator<Dictionary>,
  scope: string
): Translator<D> => {
  const join = (key: string) => {
    if (scope === '') return key;
    return `${scope}.${key}`;
  };
  const plain = translator as unknown as Call;
  const rich = translator.rich as unknown as Call;
  const scoped = (key: string, ...args: unknown[]) => plain(join(key), ...args);
  const scopedRich = (key: string, ...args: unknown[]) => rich(join(key), ...args) as ReactNode;
  return Object.assign(scoped, { rich: scopedRich }) as unknown as Translator<D>;
};
