import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import type { FC, ReactNode } from 'react';
import { createNextInstance } from '@lib/createNextInstance';
import { createPersist } from '@lib/i18n/persist/createPersist';
import { NextSync } from '@lib/nextSync';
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
 * Reparte por contexto lo que devuelve `loadI18n` a los `useT` y `useLocale` de un layout de Next y mantiene el idioma sincronizado.
 *
 * Cambiar de idioma guarda (`save`, un server action), escribe la cookie y hace `router.refresh()`: el layout se vuelve a ejecutar en el servidor y trae el diccionario nuevo por las props. Con el idioma en la URL (`routing`) en vez de refrescar navega con `router.replace` a la misma ruta, query y hash con el idioma nuevo. Si `save` falla el idioma se aplica igual y queda pendiente (`useLocale().pending`): se reintenta al volver la red, al cargar y a los 2 s, 10 s y 30 s. Si el idioma recibido difiere de la cookie (el backend manda), al montar se corrige la cookie. Si el servidor no obtuvo respuesta de `resolve` (`origin: 'fallback'`) y `resolve` es una server action, se reintenta desde el cliente a 1 s y 3 s; también se consulta al volver a la pestaña (`revalidate`); una respuesta distinta se aplica con la cookie y `router.refresh()`, salvo que el usuario haya elegido otro idioma o haya un guardado pendiente. Las pestañas del mismo navegador se avisan por `BroadcastChannel`.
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
  const { resolve, origin } = i18n;
  const { name, maxAge, sameSite } = cookie;
  const dev = Boolean(i18n.dev);
  const interval = i18n.revalidate && i18n.revalidate.minInterval;

  const [sync] = useState(
    () =>
      new NextSync({
        persistence: createPersist({ type: 'cookie', name, maxAge, sameSite }, dev),
        locales,
      })
  );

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
        dev,
        save,
        pending: sync.pending,
        onError,
        onMissingKey,
        refresh: () => router.refresh(),
        navigate,
        broadcast: sync.broadcast,
        onChoose: sync.choose,
      }),
    [
      locale,
      locales,
      defaultLocale,
      dictionary,
      cookie,
      dev,
      save,
      sync,
      onError,
      onMissingKey,
      router,
      navigate,
    ]
  );

  useEffect(() => {
    sync.update({ locale, locales, save, onError, instance });
  });

  useEffect(() => {
    const persistence = createPersist({ type: 'cookie', name, maxAge, sameSite }, dev);
    if (persistence.read() !== locale) persistence.write(locale);
  }, [locale, name, maxAge, sameSite, dev]);

  useEffect(
    () => sync.start({ cookieName: name, resolve, origin, interval, routing }),
    [sync, name, resolve, origin, interval, routing]
  );

  return <I18nContext.Provider value={instance}>{children}</I18nContext.Provider>;
};

export default NextI18nProvider;
