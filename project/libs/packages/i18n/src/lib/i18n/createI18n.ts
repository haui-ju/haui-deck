import { I18n } from './index';
import type { Config } from '@typings/i18n.type';

/**
 * Crea la instancia de i18n de una aplicación (en Next, una por petición); valida la config y lanza un `Error` que nombra la opción y el valor recibido. El idioma inicial sale de `resolve()` (tu backend), luego del storage de `persist`, del idioma del navegador (`detect`) y por último de `defaultLocale`.
 *
 * @param locales - `readonly Locale[]`. Idiomas disponibles, como literales (`['es', 'en'] as const`); de aquí sale el tipo `Locale`. Obligatorio; no vacío y sin repetidos (se guarda una copia congelada).
 * @param defaultLocale - `Locale`. Uno de `locales`: idioma de los tipos de las claves y último recurso; si no está en `locales` lanza un error. Obligatorio.
 * @param loaders - `Loaders`. Cargadores de los diccionarios que genera `/deck-front-i18n` en `src/i18n/generated.ts`: el idioma por defecto viaja con el código y los demás se cargan al elegirlos. Obligatorio; debe tener un cargador por cada idioma de `locales` (el tipo lo exige). Un cargador que no devuelve un objeto de traducciones se reporta a `onError`.
 * @param resolve - `({ signal }) => Promise<Locale | null | undefined>`. Lee el idioma del usuario en tu backend (la fuente de verdad); `undefined` o `null` si no hay sesión. Se consulta en cada carga y su respuesta manda sobre la caché de `persist` (y se escribe en ella). Si devuelve un idioma que no está en `locales` se usa `defaultLocale`; si falla o tarda más de `resolveTimeout` (se avisa a `onError`) se pinta con el orden de cuando no devuelve nada (storage de `persist`, navegador, `defaultLocale`), el cliente reintenta a 1 s y a 3 s y cualquier respuesta tardía se aplica, salvo que el usuario haya elegido otro idioma o haya un guardado pendiente. Con un guardado pendiente no se consulta.
 * @param resolveTimeout - `number`. Milisegundos máximos que se espera a `resolve` antes de pintar (retrasa el primer pintado); entero entre 1 y 2_147_483_647; por defecto 500.
 * @param revalidate - `false | { minInterval?: number }`. Vuelve a consultar `resolve` al volver a la pestaña, como mucho una vez cada `minInterval` milisegundos (por defecto 60_000); `false` lo desactiva.
 * @param broadcast - `BroadcastLike`. La clase `Broadcast` de `@haui-ju/web/broadcast-channel` (i18n no depende de ese paquete): las pestañas del mismo navegador se avisan cuando cambia el idioma o termina un guardado pendiente, y una pestaña nueva pregunta el idioma actual a las otras (`ask`) y aplica una respuesta válida, salvo que el backend haya respondido, el usuario haya elegido o haya un guardado pendiente. Los mensajes llevan una versión y gana la elección de mayor versión, no la última en llegar. Namespace `i18n`, canal `locale-<nombre de la cookie>`. Sin ella, cada pestaña va por su cuenta.
 * @param loadTimeout - `number`. Milisegundos máximos que se espera la carga del diccionario del idioma inicial antes de pintar; al vencer se pinta `defaultLocale`, se avisa a `onError` y, al terminar la carga, se aplica ese idioma salvo que el usuario ya haya elegido otro; también limita la carga de `setLocale` (al vencer devuelve `false`). Entero entre 1 y 2_147_483_647; por defecto 5_000. Solo React: en Next el diccionario se carga en el servidor.
 * @param saveTimeout - `number`. Milisegundos máximos que se espera a `persist.save`; al vencer se avisa a `onError`, el idioma se aplica igual y queda pendiente de guardar; un `save` colgado no bloquea los siguientes; por defecto 10_000. Solo React.
 * @param persist - `Persist`. Cómo se guarda el idioma al cambiarlo: `'cookie'`, `'localStorage'` o `'sessionStorage'`; `{ type, name?, maxAge? }` (`name` es el nombre con el que se guarda, por defecto `locale`; `maxAge` solo con `cookie`, en milisegundos, número finito mayor que 0, por defecto 7 días: 604_800_000; `sameSite` solo con `cookie`: `'lax'` (por defecto), `'strict'` o `'none'`, que escribe `SameSite=None; Secure` y hace falta dentro de un iframe de otro sitio; con `dev: true` se escribe `SameSite=Lax` sin `Secure`); una función `save` que llama a tu backend (si falla, el idioma se aplica igual y queda pendiente: `useLocale().pending` y `retrySave()`); o `{ storage?, save? }`, donde `storage` es cualquiera de las formas anteriores y `maxAge` va dentro de él. No se pueden mezclar: `{ storage: 'cookie', maxAge: 60 }` no compila. Sin valor o `null` no guarda nada; en Next `storage` debe ser una cookie.
 * @param detect - `boolean`. Con `true` (o sin valor), si `resolve` no devuelve nada y no hay idioma guardado se usa el del navegador cuando está en `locales` (`pt-BR` exacto o solo `pt`; en Next, `Accept-Language`); con `false` se usa `defaultLocale`.
 * @param htmlLang - `boolean`. Con `true` (o sin valor), `<html lang>` y `<html dir>` siguen al idioma activo (WCAG 3.1.1); con `false` no se tocan.
 * @param onError - `(error: unknown, locale: Locale) => void`. Se llama cuando falla `save`, `resolve` o la carga de un diccionario, además de `console.error`; si lanza, el error se ignora (se muestra con `console.error`).
 * @param onMissingKey - `(key: string, locale: Locale) => void`. Se llama una vez por clave e idioma cuando `t('clave')` no la encuentra (la traducción sigue devolviendo la clave); con `dev: true`, además, se avisa con `console.warn`.
 * @param dev - `boolean`. Modo desarrollo (http): con `true` una cookie `sameSite: 'none'` se escribe `SameSite=Lax` sin `Secure` y las claves que faltan avisan con `console.warn`; con `false` se escribe `SameSite=None; Secure` y no hay avisos por consola. Pásalo desde tu entorno (`dev: process.env.NODE_ENV !== 'production'`); por defecto `false` (producción).
 * @returns `I18n`. La instancia: `await i18n.ready()` antes del primer render.
 *
 * @example
 * export const i18n = createI18n({
 *   locales: ['es', 'en'] as const,
 *   defaultLocale: 'es',
 *   loaders,
 *   resolve: async () => (await getUser())?.locale,
 *   persist: { storage: { type: 'cookie', name: 'app-lang' } },
 * });
 */
export const createI18n = ({
  locales,
  defaultLocale,
  loaders,
  resolve,
  resolveTimeout,
  revalidate,
  broadcast,
  loadTimeout,
  saveTimeout,
  persist,
  detect,
  htmlLang,
  onError,
  onMissingKey,
  dev,
}: Config) =>
  new I18n({
    locales,
    defaultLocale,
    loaders,
    resolve,
    resolveTimeout,
    revalidate,
    broadcast,
    loadTimeout,
    saveTimeout,
    persist,
    detect,
    htmlLang,
    onError,
    onMissingKey,
    dev,
  });
