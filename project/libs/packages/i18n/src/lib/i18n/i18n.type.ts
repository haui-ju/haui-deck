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

export type Loaders = { readonly [L in Locale]?: LocaleLoader } & {
  readonly [locale: string]: LocaleLoader | undefined;
};

export type StorageKind = 'cookie' | 'localStorage' | 'sessionStorage';

export type StorageSpec =
  | { type: 'cookie'; name?: string; maxAge?: number }
  | { type: 'localStorage' | 'sessionStorage'; name?: string };

export type StorageOption = StorageKind | StorageSpec;

export type Save = (locale: Locale) => void | Promise<void>;

type PersistStorage = StorageSpec & { storage?: never; save?: never };

type PersistObject = {
  storage?: StorageOption;
  save?: Save;
  type?: never;
  name?: never;
  maxAge?: never;
};

export type Persist = null | StorageKind | PersistStorage | Save | PersistObject;

export interface Config {
  locales: readonly Locale[];
  defaultLocale: Locale;
  loaders: Loaders;
  resolve?: () => Promise<Locale | string | null | undefined> | Locale | string | null | undefined;
  resolveTimeout?: number;
  loadTimeout?: number;
  persist?: Persist;
  detect?: boolean;
  htmlLang?: boolean;
  onError?: (error: unknown, locale: Locale) => void;
}

export interface I18nInstance {
  readonly locales: readonly Locale[];
  readonly defaultLocale: Locale;
  getLocale: () => Locale;
  getDictionary: () => Dictionary;
  subscribe: (listener: () => void) => () => void;
  setLocale: (locale: Locale) => Promise<boolean>;
  applyLocale: (locale: Locale) => Promise<boolean>;
}
