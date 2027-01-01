/**
 * Milisegundos máximos que se espera a `resolve` antes de pintar.
 */
export const DEFAULT_RESOLVE_TIMEOUT = 1_500;

/**
 * Milisegundos máximos que se espera la carga del diccionario del idioma inicial (solo React).
 */
export const DEFAULT_LOAD_TIMEOUT = 5_000;

/**
 * Duración de la cookie de `persist` en milisegundos (un año). Solo se convierte a segundos al escribir `max-age`.
 */
export const DEFAULT_MAX_AGE = 31_536_000_000;

/**
 * Nombre con el que se guarda el idioma en la cookie o el storage de `persist`.
 */
export const DEFAULT_COOKIE_NAME = 'locale';

/**
 * Nombre del parámetro de ruta del idioma (la carpeta `app/[lang]`) cuando `routing.param` no se indica.
 */
export const DEFAULT_ROUTING_PARAM = 'lang';
