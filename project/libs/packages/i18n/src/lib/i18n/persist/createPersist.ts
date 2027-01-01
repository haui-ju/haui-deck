import { DEFAULT_COOKIE_NAME, DEFAULT_MAX_AGE } from '../../defaults';
import type { Locale, Persist, Save, StorageOption, StorageSpec } from '../i18n.type';

interface Reader {
  read: () => string | undefined;
  write: (locale: Locale) => void;
}

export interface Persistence {
  save?: Save;
  read: () => string | undefined;
  write: (locale: Locale) => void;
}

const nothing: Reader = { read: () => undefined, write: () => undefined };

const webStorage = (kind: 'localStorage' | 'sessionStorage', name: string): Reader => ({
  read: () => {
    try {
      return globalThis[kind]?.getItem(name) ?? undefined;
    } catch {
      return undefined;
    }
  },
  write: locale => {
    try {
      globalThis[kind]?.setItem(name, locale);
    } catch {
      return;
    }
  },
});

const cookie = (name: string, maxAge: number): Reader => ({
  read: () => {
    try {
      const jar = globalThis.document?.cookie ?? '';
      const found = jar.split('; ').find(pair => pair.startsWith(`${name}=`));
      if (!found) return undefined;
      return decodeURIComponent(found.slice(name.length + 1));
    } catch {
      return undefined;
    }
  },
  write: locale => {
    try {
      if (!globalThis.document) return;
      const attributes = [`path=/`, `max-age=${Math.ceil(maxAge / 1000)}`, 'SameSite=Lax'];
      if (globalThis.location?.protocol === 'https:') attributes.push('Secure');
      globalThis.document.cookie = `${name}=${encodeURIComponent(locale)}; ${attributes.join('; ')}`;
    } catch {
      return;
    }
  },
});

const isStorage = (value: Exclude<Persist, null | Save>): value is StorageOption =>
  typeof value === 'string' || typeof value.type === 'string';

const normalized = (option: StorageOption) => {
  if (typeof option === 'string') return { type: option };
  return option;
};

const maxAgeOf = (spec: StorageSpec): number => {
  if ('maxAge' in spec && spec.maxAge !== undefined) return spec.maxAge;
  return DEFAULT_MAX_AGE;
};

const readerOf = (option: StorageOption | undefined): Reader => {
  if (!option) return nothing;
  const spec = normalized(option);
  const name = ('name' in spec && spec.name) || DEFAULT_COOKIE_NAME;
  if (spec.type === 'cookie') {
    return cookie(name, maxAgeOf(spec));
  }
  return webStorage(spec.type, name);
};

/**
 * Interpreta la opción `persist` y devuelve cómo leer y escribir la caché local y qué función guarda en el servidor. Escribir nunca lanza (cookies bloqueadas, modo privado, iframe sin acceso).
 *
 * @param persist - `Persist | undefined`. `null` o ausente no guarda nada; un texto es un `storage`; una función es `save`; un objeto trae `storage`, `save` o los dos.
 */
export const createPersist = (persist: Persist | undefined): Persistence => {
  if (!persist) return nothing;
  if (typeof persist === 'function') return { ...nothing, save: persist };
  if (isStorage(persist)) return readerOf(persist);
  return { ...readerOf(persist.storage), save: persist.save };
};

const storageOf = (persist: Exclude<Persist, null | Save>) => {
  if (isStorage(persist)) return persist;
  return persist.storage;
};

export interface CookieSpec {
  name: string;
  maxAge: number;
}

/**
 * Nombre y duración de la cookie de `persist`, o `null` si el `storage` no es una cookie (o no hay `persist`).
 *
 * @param persist - `Persist | undefined`. La opción `persist` de `createI18n`.
 */
export const cookieOf = (persist: Persist | undefined): CookieSpec | null => {
  if (!persist || typeof persist === 'function') return null;
  const option = storageOf(persist);
  if (!option) return null;
  const spec = normalized(option);
  if (spec.type !== 'cookie') return null;
  return {
    name: ('name' in spec && spec.name) || DEFAULT_COOKIE_NAME,
    maxAge: maxAgeOf(spec),
  };
};
