import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import type { FC, ReactNode } from 'react';
import { createNextInstance } from './lib/createNextInstance';
import { createPersist } from '@lib/createPersist';
import { LatestNavigation } from './lib/latestNavigation';
import { NextSync } from './lib/nextSync';
import { notFoundPage } from './lib/notFoundPage';
import { swapLocale } from './lib/swapLocale';
import { I18nContext } from '@store/I18nContext';
import type { BroadcastLike } from '@typings/i18n.type';
import type { LoadedI18n } from '@typings/next.type';

const navigation = new LatestNavigation();

/**
 * Milisegundos tras los que un refresco sin cambio de idioma se da por terminado y se repite si el último pedido difiere.
 */
const REFRESH_TIMEOUT = 1_500;

interface Props extends Omit<LoadedI18n, 'dir'> {
  dir?: LoadedI18n['dir'];
  children: ReactNode;
  broadcast?: BroadcastLike;
  onError?: (error: unknown, locale: string) => void;
  onMissingKey?: (key: string, locale: string) => void;
}

/**
 * Reparte por contexto lo que devuelve `loadI18n` a los `useT` y `useLocale` de un layout de Next y mantiene el idioma sincronizado.
 *
 * Cambiar de idioma guarda (`save`, un server action), escribe la cookie y hace `router.refresh()` (de uno en uno, también con `LatestNavigation`: en una ráfaga se refresca al primero y, al confirmarse, una sola vez más si el último difiere): el layout se vuelve a ejecutar en el servidor y trae el diccionario nuevo por las props. Con el idioma en la URL (`routing`) en vez de refrescar navega con `router.replace` a la misma ruta, query y hash con el idioma nuevo, de una navegación en una (`LatestNavigation`, una sola para toda la página porque al cambiar el idioma el layout `[lang]` se remonta y el provider con él): en una ráfaga de cambios se navega al primero y, al confirmarse, una sola vez al último. Si `save` falla el idioma se aplica igual y queda pendiente (`useLocale().pending`): se reintenta al volver la red, al cargar y a los 2 s, 10 s y 30 s. Si el idioma recibido difiere de la cookie (el backend manda), al montar se corrige la cookie; si la cookie cambió después de que el servidor decidió (otra pestaña eligió otro idioma mientras esta cargaba), se aplica la de la cookie. Con el idioma en la URL la cookie solo se actualiza al mostrar una página que existe, no en un 404. Los reintentos y revalidaciones no se reinician aunque cambie la identidad de `resolve`. `clearPending()` del `useLocale` borra el guardado pendiente (para el cierre de sesión). Si el servidor no obtuvo respuesta de `resolve` (`origin: 'fallback'`) y `resolve` es una server action, se reintenta desde el cliente a 1 s y 3 s; también se consulta al volver a la pestaña (`revalidate`); una respuesta distinta se aplica con la cookie y `router.refresh()`, salvo que el usuario haya elegido otro idioma o haya un guardado pendiente. Con `broadcast` (la clase `Broadcast` de `@haui-ju/web/broadcast-channel`, en modo cookie) las pestañas del mismo navegador se avisan del idioma (mensajes versionados: gana la última elección) y una pestaña nueva pregunta el idioma actual a las otras; sin ella cada pestaña va por su cuenta, y con el idioma en la URL tampoco hay sincronía (cada pestaña sigue su URL). Next no deja pasar una clase desde un componente de servidor: `broadcast` se pasa desde un componente de cliente (`I18nAppProvider`).
 *
 * @param props - `LoadedI18n & { children, broadcast?, onError?, onMissingKey? }`. `broadcast` y `onMissingKey` van aquí porque una clase o una función no viajan del servidor al cliente: son las del navegador. Se pasa `{...i18n}` tal cual.
 *
 * @example
 * <I18nProvider {...i18n}>{children}</I18nProvider>
 */
const NextI18nProvider: FC<Props> = ({ children, broadcast, onError, onMissingKey, ...i18n }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { locale, locales, defaultLocale, dictionary, cookie, save, routing } = i18n;
  const { resolve, origin } = i18n;
  const hasResolve = Boolean(resolve);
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

  const [refreshing] = useState(() => new LatestNavigation(0, REFRESH_TIMEOUT, 2));

  const navigate = useMemo(() => {
    if (!routing) return refreshing.request;
    return navigation.request;
  }, [routing, refreshing]);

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
        queue: sync.queue,
        onChoose: sync.choose,
        current: sync.latest,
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
    navigation.attach(next => {
      const { search, hash } = window.location;
      router.replace(swapLocale(locales, next, `${pathname}${search}${hash}`));
    });
  });

  useEffect(() => {
    refreshing.attach(() => router.refresh());
  });

  useEffect(() => () => refreshing.stop(), [refreshing]);

  useEffect(() => {
    navigation.settle(locale);
    refreshing.settle(locale);
  }, [locale, refreshing]);

  useEffect(() => {
    sync.update({ locale, locales, save, resolve, onError, instance });
  });

  useEffect(() => {
    if (routing && notFoundPage()) return;
    sync.reconcile(origin, Boolean(routing));
  }, [sync, locale, origin, routing]);

  useEffect(
    () =>
      sync.start({ cookieName: name, resolves: hasResolve, origin, interval, routing, broadcast }),
    [sync, name, hasResolve, origin, interval, routing, broadcast]
  );

  return <I18nContext.Provider value={instance}>{children}</I18nContext.Provider>;
};

export default NextI18nProvider;
