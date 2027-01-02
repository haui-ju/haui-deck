import {
  DEFAULT_COOKIE_NAME,
  DEFAULT_MAX_AGE,
  DEFAULT_SAME_SITE,
  PENDING_SUFFIX,
} from '@lib/defaults';
import type {
  Locale,
  Persist,
  SameSite,
  Save,
  StorageOption,
  StorageSpec,
} from '@typings/i18n.type';

interface Reader {
  read: () => string | undefined;
  write: (locale: Locale) => void;
  clear: () => void;
}

export interface Persistence {
  save?: Save;
  name: string;
  read: () => string | undefined;
  write: (locale: Locale) => void;
  readPending: () => string | undefined;
  writePending: (locale: Locale) => void;
  clearPending: () => void;
}

const nothing: Reader = { read: () => undefined, write: () => undefined, clear: () => undefined };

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
  clear: () => {
    try {
      globalThis[kind]?.removeItem(name);
    } catch {
      return;
    }
  },
});

interface CookieOptions {
  maxAge: number;
  sameSite: SameSite;
  dev: boolean;
}

const SAME_SITE_ATTRIBUTE: Record<SameSite, string> = {
  lax: 'SameSite=Lax',
  strict: 'SameSite=Strict',
  none: 'SameSite=None',
};

const effectiveSameSite = (sameSite: SameSite, dev: boolean): SameSite => {
  if (dev && sameSite === 'none') return 'lax';
  return sameSite;
};

const cookieAttributes = (
  seconds: number,
  { sameSite, dev }: Omit<CookieOptions, 'maxAge'>
): string => {
  const effective = effectiveSameSite(sameSite, dev);
  const attributes = ['path=/', `max-age=${seconds}`, SAME_SITE_ATTRIBUTE[effective]];
  const secure = effective === 'none' || globalThis.location?.protocol === 'https:';
  if (secure) attributes.push('Secure');
  return attributes.join('; ');
};

const cookie = (name: string, options: CookieOptions): Reader => ({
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
      const seconds = Math.ceil(options.maxAge / 1000);
      globalThis.document.cookie = `${name}=${encodeURIComponent(locale)}; ${cookieAttributes(seconds, options)}`;
    } catch {
      return;
    }
  },
  clear: () => {
    try {
      if (!globalThis.document) return;
      globalThis.document.cookie = `${name}=; ${cookieAttributes(0, options)}`;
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

const sameSiteOf = (spec: StorageSpec): SameSite => {
  if ('sameSite' in spec && spec.sameSite !== undefined) return spec.sameSite;
  return DEFAULT_SAME_SITE;
};

const nameOf = (spec: StorageSpec): string => ('name' in spec && spec.name) || DEFAULT_COOKIE_NAME;

const storeOf = (spec: StorageSpec, name: string, dev: boolean): Reader => {
  if (spec.type === 'cookie') {
    return cookie(name, { maxAge: maxAgeOf(spec), sameSite: sameSiteOf(spec), dev });
  }
  return webStorage(spec.type, name);
};

const storesOf = (spec: StorageSpec | undefined, dev: boolean) => {
  if (!spec) return { name: DEFAULT_COOKIE_NAME, main: nothing, pending: nothing };
  const name = nameOf(spec);
  return {
    name,
    main: storeOf(spec, name, dev),
    pending: storeOf(spec, `${name}${PENDING_SUFFIX}`, dev),
  };
};

const withPending = (spec: StorageSpec | undefined, dev: boolean, save?: Save): Persistence => {
  const { name, main, pending } = storesOf(spec, dev);
  return {
    save,
    name,
    read: main.read,
    write: main.write,
    readPending: pending.read,
    writePending: pending.write,
    clearPending: pending.clear,
  };
};

/**
 * Interpreta la opción `persist` y devuelve cómo leer y escribir la caché local (y el idioma pendiente de guardar, con el mismo almacenamiento bajo `<nombre>-pending`) y qué función guarda en el servidor. Escribir nunca lanza (cookies bloqueadas, modo privado, iframe sin acceso).
 *
 * @param persist - `Persist | undefined`. `null` o ausente no guarda nada; un texto es un `storage`; una función es `save`; un objeto trae `storage`, `save` o los dos.
 * @param dev - `boolean`. Con `true` una cookie `sameSite: 'none'` se escribe `SameSite=Lax` sin `Secure` (http). Con `false` se escribe `SameSite=None; Secure`. Por defecto `false`.
 */
export const createPersist = (persist: Persist | undefined, dev = false): Persistence => {
  if (!persist) return withPending(undefined, dev);
  if (typeof persist === 'function') return withPending(undefined, dev, persist);
  if (isStorage(persist)) return withPending(normalized(persist), dev);
  if (!persist.storage) return withPending(undefined, dev, persist.save);
  return withPending(normalized(persist.storage), dev, persist.save);
};

const storageOf = (persist: Exclude<Persist, null | Save>) => {
  if (isStorage(persist)) return persist;
  return persist.storage;
};

export interface CookieSpec {
  name: string;
  maxAge: number;
  sameSite: SameSite;
}

/**
 * Nombre, duración y `SameSite` de la cookie de `persist`, o `null` si el `storage` no es una cookie (o no hay `persist`).
 *
 * @param persist - `Persist | undefined`. La opción `persist` de `createI18n`.
 */
export const cookieOf = (persist: Persist | undefined): CookieSpec | null => {
  if (!persist || typeof persist === 'function') return null;
  const option = storageOf(persist);
  if (!option) return null;
  const spec = normalized(option);
  if (spec.type !== 'cookie') return null;
  return { name: nameOf(spec), maxAge: maxAgeOf(spec), sameSite: sameSiteOf(spec) };
};
