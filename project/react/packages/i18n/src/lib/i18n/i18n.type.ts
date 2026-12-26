import type { ReactNode } from 'react';

export type Locale = string;

export interface Config {
  locales: readonly Locale[];
  main: Locale;
  detect?: boolean;
  htmlLang?: boolean;
}

type Value = string | number | boolean;

type Entry = string | { readonly [caseKey: string]: string };

export type Dictionary = { readonly [key: string]: Entry };

type Placeholders<S extends string> = S extends `${string}{${infer P}}${infer Rest}`
  ? P | Placeholders<Rest>
  : never;

type Params<P extends string> = { [K in P]: Value };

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

export type Loaders<D extends Dictionary> = Partial<
  Record<Locale, () => Promise<{ default: Translation<D> }>>
>;

export interface Bundle<D extends Dictionary> {
  get: (locale: Locale) => Dictionary;
  load: (locale: Locale) => Promise<void>;
  main: D;
}
