import type { ReactNode } from 'react';

export interface Register {}

export type Locale = Register extends { locale: infer L extends string } ? L : string;

type Value = string | number | boolean;

type Entry = string | { readonly [caseKey: string]: string };

export type Dictionary = { readonly [key: string]: Entry };

type Placeholders<S extends string> = S extends `${string}{${infer P}}${infer Rest}`
  ? P | Placeholders<Rest>
  : never;

type Params<P extends string> = { [K in P]: Value | null | undefined };

type RuleKey = `${'=' | '<' | '<=' | '>' | '>='}${number}`;

type CaseKeys<E> = Exclude<keyof E, 'other'>;

type CaseTexts<E> = E[keyof E] & string;

type Extra<E> = Exclude<Placeholders<CaseTexts<E>>, 'value'>;

type Exact<K> = K extends 'true' ? true : K extends 'false' ? false : K;

type Selector<E> = [CaseKeys<E>] extends [RuleKey]
  ? number
  : 'other' extends keyof E
    ? Value
    : Exact<CaseKeys<E>>;

type Args<E> = E extends string
  ? [Placeholders<E>] extends [never]
    ? []
    : [params: Params<Placeholders<E>>]
  : [Extra<E>] extends [never]
    ? [value: Selector<E>]
    : [params: { value: Selector<E> } & Params<Extra<E>>];

type RenderableNames<E> = E extends string ? Placeholders<E> : Placeholders<CaseTexts<E>>;

type Renderers<E> = { readonly [P in RenderableNames<E>]?: (value: string) => ReactNode };

type RichArgs<E> = [...Args<E>, renderers: Renderers<E>];

export type Part = string | { readonly name: string; readonly value: string };

export type PlainTranslator<D extends Dictionary> = <K extends keyof D & string>(
  key: K,
  ...args: Args<D[K]>
) => string;

type RichTranslator<D extends Dictionary> = <K extends keyof D & string>(
  key: K,
  ...args: RichArgs<D[K]>
) => ReactNode;

export type Translator<D extends Dictionary> = PlainTranslator<D> & {
  readonly rich: RichTranslator<D>;
};

export type Translation<D extends Dictionary> = {
  readonly [K in keyof D]: D[K] extends string ? string : { readonly [C in keyof D[K]]: string };
};

type Join<P extends string, K extends string> = P extends '' ? K : `${P}.${K}`;

type Entries<S> = {
  [P in keyof S & string]: {
    [K in keyof S[P] & string]: { key: Join<P, K>; value: S[P][K] };
  }[keyof S[P] & string];
}[keyof S & string];

export type Flat<S> = { [E in Entries<S> as E['key']]: E['value'] };

type RegisteredScopes = Register extends { scopes: infer S } ? S : never;

export type Messages = [RegisteredScopes] extends [never] ? Dictionary : Flat<RegisteredScopes>;

export type ScopeName<S = RegisteredScopes> = [S] extends [never]
  ? string
  : (keyof S & string) | '';

export type ScopeMessages<P extends string, S = RegisteredScopes> = [S] extends [never]
  ? Dictionary
  : P extends keyof S
    ? S[P] extends Dictionary
      ? S[P]
      : never
    : P extends ''
      ? Record<never, never>
      : never;

export type ScopeDictionaries = { readonly [scope: string]: Dictionary };

export type ScopeLoaders = {
  readonly [scope: string]: () => Promise<{ default: Dictionary }>;
};

export type LocaleLoader = ScopeDictionaries | (() => Promise<Dictionary>);

export type Loaders = { readonly [L in Locale]: LocaleLoader };

export type StorageKind = 'cookie' | 'localStorage' | 'sessionStorage';

type CookieStorage = {
  type: 'cookie';
  /**
   * Nombre con el que se guarda el idioma.
   *
   * @default 'locale'
   */
  name?: string;
  /**
   * Duración de la cookie en milisegundos (se escribe como `max-age` en segundos); número finito mayor que 0.
   *
   * @default 31_536_000_000 (un año)
   */
  maxAge?: number;
};

type WebStorage = {
  type: 'localStorage' | 'sessionStorage';
  /**
   * Nombre con el que se guarda el idioma.
   *
   * @default 'locale'
   */
  name?: string;
};

export type StorageSpec = CookieStorage | WebStorage;

export type StorageOption = StorageKind | StorageSpec;

export type Save = (locale: Locale) => void | Promise<void>;

type PersistStorage = StorageSpec & { storage?: never; save?: never };

type PersistObject = {
  /**
   * Caché local del idioma: `'cookie'`, `'localStorage'`, `'sessionStorage'` o `{ type, name?, maxAge? }` (`maxAge` en milisegundos, solo con cookie).
   *
   * @default undefined (no guarda en el navegador)
   */
  storage?: StorageOption;
  /**
   * Guarda el idioma en tu backend al cambiarlo con `setLocale`.
   *
   * @default undefined (no guarda en el backend)
   */
  save?: Save;
  type?: never;
  name?: never;
  maxAge?: never;
};

export type Persist = null | StorageKind | PersistStorage | Save | PersistObject;

export interface Config {
  /**
   * Idiomas disponibles, como literales (`['es', 'en'] as const`).
   */
  locales: readonly Locale[];
  /**
   * Uno de `locales`: idioma de los tipos de las claves y último recurso.
   */
  defaultLocale: Locale;
  /**
   * Cargadores de los diccionarios que genera `/deck-front-i18n` en `src/i18n/generated.ts`.
   */
  loaders: Loaders;
  /**
   * Lee el idioma del usuario en tu backend (la fuente de verdad); `undefined` o `null` si no hay sesión.
   *
   * Recibe `{ signal }`, que se aborta al vencer `resolveTimeout`: pásalo a `fetch` para cancelar la petición. Sin parámetros también es válido. Un rechazo causado por el aborto no se informa a `onError` (el timeout ya se informó).
   *
   * @default undefined (se usa la caché de `persist`, el navegador y `defaultLocale`)
   */
  resolve?: (options: {
    signal: AbortSignal;
  }) => Promise<Locale | string | null | undefined> | Locale | string | null | undefined;
  /**
   * Milisegundos máximos que se espera a `resolve` antes de pintar; retrasa el primer pintado.
   *
   * @default 1_500 (milisegundos)
   */
  resolveTimeout?: number;
  /**
   * Milisegundos máximos que se espera la carga de un diccionario, tanto la del idioma inicial (al vencer se pinta `defaultLocale`) como la de `setLocale` (al vencer devuelve `false`). Entero entre 1 y 2_147_483_647. Solo React: en Next el diccionario se carga en el servidor.
   *
   * @default 5_000 (milisegundos)
   */
  loadTimeout?: number;
  /**
   * Milisegundos máximos que se espera a `persist.save`; al vencer `setLocale` devuelve `false`, se avisa a `onError` y un `save` colgado no bloquea los siguientes. Entero entre 1 y 2_147_483_647. Solo React.
   *
   * @default 10_000 (milisegundos)
   */
  saveTimeout?: number;
  /**
   * Cómo se guarda el idioma al cambiarlo; `maxAge` de la cookie va en milisegundos.
   *
   * @default null (no guarda nada)
   */
  persist?: Persist;
  /**
   * Con `true`, sin `resolve` ni idioma guardado se usa el del navegador cuando está en `locales`.
   *
   * @default true
   */
  detect?: boolean;
  /**
   * Con `true`, `<html lang>` sigue al idioma activo.
   *
   * @default true
   */
  htmlLang?: boolean;
  /**
   * Se llama cuando falla `save`, `resolve` o la carga de un diccionario, además de `console.error`.
   *
   * @default undefined (solo `console.error`)
   */
  onError?: (error: unknown, locale: Locale) => void;
  /**
   * Se llama una vez por clave e idioma cuando `t('clave')` no la encuentra; la traducción sigue devolviendo la clave. Además, en desarrollo (`NODE_ENV` distinto de `production`) se avisa con `console.warn`; en producción solo se llama esta función.
   *
   * @default undefined (solo el `console.warn` de desarrollo)
   */
  onMissingKey?: (key: string, locale: Locale) => void;
}

export interface I18nInstance {
  readonly locales: readonly Locale[];
  readonly defaultLocale: Locale;
  getLocale: () => Locale;
  getDictionary: () => Dictionary;
  subscribe: (listener: () => void) => () => void;
  setLocale: (locale: Locale) => Promise<boolean>;
  applyLocale: (locale: Locale) => Promise<boolean>;
  reportMissing?: (key: string) => void;
}
