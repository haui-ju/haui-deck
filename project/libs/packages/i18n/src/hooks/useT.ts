import { useSyncExternalStore } from 'react';
import { useI18n } from '@hooks/useI18n';
import type {
  Dictionary,
  Messages,
  ScopeMessages,
  ScopeName,
  Translator,
} from '@typings/i18n.type';
import { richTranslator } from '@lib/translation/richTranslator';
import { scopedTranslator } from '@lib/translation/scopedTranslator';

type Report = (key: string) => void;

type Rule = (key: string, caseKey: string) => void;

const SHARED = new WeakMap<object, WeakMap<object, Map<string, Translator<Dictionary>>>>();

const NO_REPORT: Report = () => undefined;

const scopesOf = (dictionary: Dictionary, report: Report) => {
  const byReport =
    SHARED.get(dictionary) ?? new WeakMap<object, Map<string, Translator<Dictionary>>>();
  SHARED.set(dictionary, byReport);
  const byScope = byReport.get(report) ?? new Map<string, Translator<Dictionary>>();
  byReport.set(report, byScope);
  return byScope;
};

const sharedTranslator = (
  dictionary: Dictionary,
  scope: string,
  report: Report,
  locale: string,
  rule?: Rule
): Translator<Dictionary> => {
  const byScope = scopesOf(dictionary, report);
  const scopeKey = `${locale}\0${scope}`;
  const fullKey = `${locale}\0`;
  const cached = byScope.get(scopeKey);
  if (cached) return cached;
  const full = byScope.get(fullKey) ?? richTranslator(dictionary, report, locale, rule);
  byScope.set(fullKey, full);
  if (scope === '') return full;
  const scoped = scopedTranslator(full, scope);
  byScope.set(scopeKey, scoped);
  return scoped;
};

interface UseT {
  <P extends ScopeName>(scope: P): Translator<ScopeMessages<P>>;
  (scope?: null): Translator<ScopeMessages<''>>;
  <D extends Dictionary = Messages>(): Translator<D>;
}

/**
 * Función de traducción del idioma activo, con las claves relativas a un ámbito (`useT('products')` → `t('header.title')`). Sin ámbito (vacío, `null` o `undefined`) es el ámbito raíz, el de `src/i18n-app/` (`t('nav.logout')`).
 *
 * Repinta al cambiar de idioma. Una clave que falta avisa una vez por clave e idioma (`onMissingKey` y `console.warn` en desarrollo) y devuelve la clave. Devuelve el mismo `t` en todos los componentes para el mismo idioma y ámbito, así que sirve como dependencia estable de `useEffect` o `useMemo`. El ámbito, las claves, las variables y los valores posibles están tipados desde `Register`. `t.rich(clave, datos, renderers)` devuelve un nodo de React y muestra cada `{variable}` con su renderer (una variable sin renderer se inserta como texto). Una variable sin valor se pinta vacía.
 *
 * @param scope - `ScopeName | null`. Opcional: el ámbito (la ruta de la vista con puntos). Vacío, `null` o `undefined`: el raíz.
 * @returns `Translator`. `t` y `t.rich` del idioma activo.
 *
 * @example
 * const t = useT('products');
 * <h1>{t('header.title')}</h1>
 * <p>{t.rich('header.welcome', { name }, { name: value => <strong>{value}</strong> })}</p>
 */
export const useT: UseT = (scope?: string | null) => {
  const i18n = useI18n();
  const locale = useSyncExternalStore(i18n.subscribe, i18n.getLocale, i18n.getLocale);
  const dictionary = useSyncExternalStore(i18n.subscribe, i18n.getDictionary, i18n.getDictionary);

  return sharedTranslator(
    dictionary,
    scope ?? '',
    i18n.reportMissing ?? NO_REPORT,
    locale,
    i18n.reportRule
  ) as never;
};
