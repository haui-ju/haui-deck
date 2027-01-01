import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import type { FC, ReactNode } from 'react';
import { createNextInstance } from '@lib/createNextInstance';
import { createPersist } from '@lib/i18n/persist/createPersist';
import { swapLocale } from '@lib/swapLocale';
import { I18nContext } from '@store/I18nContext';
import type { LoadedI18n } from '../../next/next.type';

interface Props extends Omit<LoadedI18n, 'dir'> {
  dir?: LoadedI18n['dir'];
  children: ReactNode;
  onError?: (error: unknown, locale: string) => void;
  onMissingKey?: (key: string, locale: string) => void;
}

/**
 * Reparte por contexto lo que devuelve `loadI18n` a los `useT` y `useLocale` de un layout de Next.
 *
 * Cambiar de idioma guarda (`save`, un server action), escribe la cookie y hace `router.refresh()`: el layout se vuelve a ejecutar en el servidor y trae el diccionario nuevo por las props. Con el idioma en la URL (`routing`) en vez de refrescar navega con `router.replace` a la misma ruta, query y hash con el idioma nuevo. Si el idioma recibido difiere de la cookie (el backend manda), al montar se corrige la cookie.
 *
 * @param props - `LoadedI18n & { children, onError?, onMissingKey? }`. `onMissingKey` va aquí porque una función no viaja del servidor al cliente: es la del navegador. Se pasa `{...i18n}` tal cual.
 *
 * @example
 * <I18nProvider {...i18n}>{children}</I18nProvider>
 */
const NextI18nProvider: FC<Props> = ({ children, onError, onMissingKey, ...i18n }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { locale, locales, defaultLocale, dictionary, cookie, save, routing } = i18n;

  const navigate = useMemo(() => {
    if (!routing) return undefined;
    return (next: string) => {
      const { search, hash } = window.location;
      router.replace(swapLocale(locales, next, `${pathname}${search}${hash}`));
    };
  }, [routing, locales, pathname, router]);

  const instance = useMemo(
    () =>
      createNextInstance({
        locale,
        locales,
        defaultLocale,
        dictionary,
        cookie,
        save,
        onError,
        onMissingKey,
        refresh: () => router.refresh(),
        navigate,
      }),
    [
      locale,
      locales,
      defaultLocale,
      dictionary,
      cookie,
      save,
      onError,
      onMissingKey,
      router,
      navigate,
    ]
  );

  useEffect(() => {
    const persistence = createPersist({ type: 'cookie', name: cookie.name, maxAge: cookie.maxAge });
    if (persistence.read() !== locale) persistence.write(locale);
  }, [locale, cookie.name, cookie.maxAge]);

  return <I18nContext.Provider value={instance}>{children}</I18nContext.Provider>;
};

export default NextI18nProvider;
