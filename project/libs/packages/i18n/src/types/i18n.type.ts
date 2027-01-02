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

type RuleKey = `${'=' | '!=' | '<' | '<=' | '>' | '>='}${number}`;

type PluralKey = 'zero' | 'one' | 'two' | 'few' | 'many';

type CaseKeys<E> = Exclude<keyof E, 'other'>;

type CaseTexts<E> = E[keyof E] & string;

type Extra<E> = Exclude<Placeholders<CaseTexts<E>>, 'value'>;

type Exact<K> = K extends 'true' ? true : K extends 'false' ? false : K;

type Selector<E> = [CaseKeys<E>] extends [RuleKey | PluralKey]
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

type Cases<E> = { readonly [C in keyof E as C extends PluralKey ? never : C]: string };

type Plurals = { readonly [P in PluralKey]?: string };

export type Translation<D extends Dictionary> = {
  readonly [K in keyof D]: D[K] extends string ? string : Cases<D[K]> & Plurals;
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

export type SameSite = 'lax' | 'strict' | 'none';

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
   * @default 604_800_000 (7 días)
   */
  maxAge?: number;
  /**
   * Atributo `SameSite` de la cookie: `'lax'`, `'strict'` o `'none'`. `'none'` escribe `SameSite=None; Secure` y hace falta para que el idioma se guarde dentro de un iframe de otro sitio (solo funciona en https y en `localhost`); con `dev: true` se escribe `SameSite=Lax` sin `Secure`.
   *
   * @default 'lax'
   */
  sameSite?: SameSite;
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
   * Guarda el idioma en tu backend al cambiarlo con `setLocale`. Si falla, el idioma se aplica igual y queda pendiente de guardar (`useLocale().pending`, `retrySave()`).
   *
   * @default undefined (no guarda en el backend)
   */
  save?: Save;
  type?: never;
  name?: never;
  maxAge?: never;
};

export type Persist = null | StorageKind | PersistStorage | Save | PersistObject;

/**
 * Los métodos de `Broadcast.in(namespace)` de `@haui-ju/web/broadcast-channel` que usa i18n, declarados como métodos (comparación bivariante) para que la clase real se pueda pasar aunque el proyecto declare `Channels` o `Namespaces`.
 */
export interface BroadcastScope {
  subscribe(channel: string, listener: (data: unknown) => void): () => void;
  send(channel: string, data: unknown): void;
  ask(channel: string, options?: { signal?: AbortSignal }): Promise<unknown>;
  answer(channel: string, responder: () => unknown): () => void;
}

/**
 * Lo mínimo que i18n necesita de la clase `Broadcast` de `@haui-ju/web/broadcast-channel` (i18n no depende de ese paquete): `in(namespace)` con los métodos de `BroadcastScope`.
 */
export interface BroadcastLike {
  in(namespace: string): BroadcastScope;
}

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
   * Se consulta en cada carga, como máximo `resolveTimeout`, y manda sobre la caché de `persist` (su respuesta se escribe en ella). Recibe `{ signal }`: pásalo a `fetch` para cancelar la petición. En Next, en el servidor se aborta al vencer `resolveTimeout`; en el navegador la respuesta tardía se aplica y el `signal` solo se aborta a los 10 000 ms. Sin parámetros también es válido. Si no responde a tiempo o falla, el cliente reintenta a 1 s y a 3 s. También se consulta al volver a la pestaña (ver `revalidate`).
   *
   * @default undefined (se usa la caché de `persist`, el navegador y `defaultLocale`)
   */
  resolve?: (options: {
    signal: AbortSignal;
  }) => Promise<Locale | string | null | undefined> | Locale | string | null | undefined;
  /**
   * Milisegundos máximos que se espera a `resolve` antes de pintar; retrasa el primer pintado. Solo se espera cuando hay que consultar al backend (con un guardado pendiente no se consulta).
   *
   * @default 500 (milisegundos)
   */
  resolveTimeout?: number;
  /**
   * Vuelve a consultar `resolve` al volver a la pestaña (`visibilitychange`), como mucho una vez cada `minInterval` ms, para sincronizar el idioma entre dispositivos; `false` lo desactiva. Respeta el guardado pendiente y la elección del usuario.
   *
   * @default { minInterval: 60_000 } (milisegundos)
   */
  revalidate?: false | { minInterval?: number };
  /**
   * Sincroniza las pestañas del mismo navegador: pásale la clase `Broadcast` de `@haui-ju/web/broadcast-channel`. Las demás pestañas se enteran cuando cambia el idioma o termina un guardado pendiente, y una pestaña nueva les pregunta el idioma actual (`ask`) y aplica una respuesta válida, salvo que el backend haya respondido, el usuario haya elegido o haya un guardado pendiente. Los mensajes llevan una versión (`{ locale, version }`) y gana la elección de mayor versión, no la última en llegar. Usa el namespace `i18n` y un canal por nombre de cookie (`locale-<nombre>`). Sin ella cada pestaña va por su cuenta. No se usa con el idioma en la URL (modo `routing` de Next).
   *
   * @default undefined (sin sincronía entre pestañas)
   */
  broadcast?: BroadcastLike;
  /**
   * Milisegundos máximos que se espera la carga de un diccionario, tanto la del idioma inicial (al vencer se pinta `defaultLocale`) como la de `setLocale` (al vencer devuelve `false`). Entero entre 1 y 2_147_483_647. Solo React: en Next el diccionario se carga en el servidor.
   *
   * @default 5_000 (milisegundos)
   */
  loadTimeout?: number;
  /**
   * Milisegundos máximos que se espera a `persist.save`; al vencer se avisa a `onError`, el idioma se aplica igual y queda pendiente de guardar; un `save` colgado no bloquea los siguientes. Entero entre 1 y 2_147_483_647. Solo React.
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
   * Se llama una vez por clave e idioma cuando `t('clave')` no la encuentra; la traducción sigue devolviendo la clave. Además, con `dev: true` se avisa con `console.warn`; con `dev: false` solo se llama esta función.
   *
   * @default undefined (solo el `console.warn` de `dev`)
   */
  onMissingKey?: (key: string, locale: Locale) => void;
  /**
   * Modo desarrollo (http). Con `true`, una cookie `sameSite: 'none'` se escribe `SameSite=Lax` sin `Secure` y las claves que faltan avisan con `console.warn`. Con `false`, `SameSite=None; Secure` y sin avisos por consola. Pásalo desde tu entorno.
   *
   * @default false
   */
  dev?: boolean;
}

export interface I18nInstance {
  readonly locales: readonly Locale[];
  readonly defaultLocale: Locale;
  getLocale: () => Locale;
  getDictionary: () => Dictionary;
  subscribe: (listener: () => void) => () => void;
  setLocale: (locale: Locale) => Promise<boolean>;
  applyLocale: (locale: Locale) => Promise<boolean>;
  isPending: () => boolean;
  retrySave: () => Promise<boolean>;
  clearPending: () => void;
  reportMissing?: (key: string) => void;
  reportRule?: (key: string, caseKey: string) => void;
}
