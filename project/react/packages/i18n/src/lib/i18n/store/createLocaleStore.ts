import { createJSONStorage, persist } from 'zustand/middleware';
import type { StateStorage } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';
import type { Config, Locale } from '../i18n.type';

const STORAGE_KEY = 'locale';

const memory = new Map<string, string>();

const memoryStorage: StateStorage = {
  getItem: name => memory.get(name) ?? null,
  setItem: (name, value) => {
    memory.set(name, value);
  },
  removeItem: name => {
    memory.delete(name);
  },
};

const availableStorage = (): StateStorage => {
  try {
    return globalThis.localStorage ?? memoryStorage;
  } catch {
    return memoryStorage;
  }
};

const matchLocale = (locales: readonly Locale[], tag: string): Locale | undefined => {
  const lower = tag.toLowerCase();
  const language = lower.split('-')[0];
  const exact = locales.find(locale => locale.toLowerCase() === lower);
  return exact ?? locales.find(locale => locale.toLowerCase().split('-')[0] === language);
};

const detectedLocale = ({ locales, main, detect }: Required<Config>): Locale => {
  if (!detect) return main;
  for (const tag of globalThis.navigator?.languages ?? []) {
    const match = matchLocale(locales, tag);
    if (match) return match;
  }
  return main;
};

/**
 * Store vanilla de zustand con el idioma activo, guardado con `persist` en `localStorage` (en servidor o pruebas, en memoria).
 *
 * El idioma inicial es el guardado si sigue en `locales`; si no, el del navegador (`detect`) o el principal.
 *
 * @param config - `Required<Config>`. La configuración de `I18n.configure` con sus valores por defecto.
 */
export const createLocaleStore = (config: Required<Config>) =>
  createStore<{ locale: Locale }>()(
    persist(() => ({ locale: detectedLocale(config) }), {
      name: STORAGE_KEY,
      storage: createJSONStorage(availableStorage),
      merge: (persisted, current) => {
        const saved = (persisted as { locale?: unknown } | undefined)?.locale;
        if (config.locales.includes(saved as Locale))
          return { ...current, locale: saved as Locale };
        return current;
      },
    })
  );
