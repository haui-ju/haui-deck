/**
 * Milisegundos máximos que se espera a `resolve` antes de pintar.
 */
export const DEFAULT_RESOLVE_TIMEOUT = 500;

/**
 * Milisegundos máximos que se espera la carga del diccionario del idioma inicial (solo React).
 */
export const DEFAULT_LOAD_TIMEOUT = 5_000;

/**
 * Duración de la cookie de `persist` en milisegundos (7 días). Solo se convierte a segundos al escribir `max-age`.
 */
export const DEFAULT_MAX_AGE = 604_800_000;

/**
 * Nombre con el que se guarda el idioma en la cookie o el storage de `persist`.
 */
export const DEFAULT_COOKIE_NAME = 'locale';

/**
 * Nombre del parámetro de ruta del idioma (la carpeta `app/[lang]`) cuando `routing.param` no se indica.
 */
export const DEFAULT_ROUTING_PARAM = 'lang';

/**
 * Milisegundos máximos que se espera a `persist.save` antes de darlo por fallido.
 */
export const DEFAULT_SAVE_TIMEOUT = 10_000;

/**
 * Mayor tiempo en milisegundos que admite `setTimeout` (2^31 - 1); un valor mayor dispara el temporizador de inmediato. Es el límite de `resolveTimeout`, `loadTimeout` y `saveTimeout`.
 */
export const MAX_TIMEOUT = 2_147_483_647;

/**
 * Milisegundos mínimos entre dos consultas de `resolve` al volver a la pestaña (`revalidate.minInterval`).
 */
export const DEFAULT_REVALIDATE_INTERVAL = 60_000;

/**
 * Milisegundos máximos de una consulta de `resolve` en segundo plano (reintentos, respuesta tardía y revalidación); al vencer se aborta su `signal`.
 */
export const BACKGROUND_TIMEOUT = 10_000;

/**
 * Esperas en milisegundos antes de cada reintento de `resolve` en el cliente tras fallar la primera consulta.
 */
export const RESOLVE_RETRY_DELAYS = [1_000, 3_000] as const;

/**
 * Esperas en milisegundos antes de cada reintento automático de un guardado pendiente (además de `online`, la próxima carga y `retrySave`).
 */
export const SAVE_RETRY_DELAYS = [2_000, 10_000, 30_000] as const;

/**
 * Sufijo del nombre con el que se guarda el idioma pendiente de guardar en el backend (`locale-pending`).
 */
export const PENDING_SUFFIX = '-pending';

/**
 * Valor de `SameSite` de la cookie de idioma cuando no se indica `sameSite`.
 */
export const DEFAULT_SAME_SITE = 'lax';

/**
 * Milisegundos que puede adelantarse el reloj de la versión de un mensaje de idioma respecto al de esta pestaña; una versión más adelantada se rechaza.
 */
export const MAX_CLOCK_SKEW = 60_000;

/**
 * Milisegundos tras los que el idioma que Next espera pintar (`wanted`) se da por perdido si la página no lo muestra; a partir de entonces vuelven a valer los mensajes, las respuestas de `resolve` y la cookie.
 */
export const WANTED_TTL = 10_000;
