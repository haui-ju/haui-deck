## Decisiones

- Milisegundos en todo el paquete: `resolveTimeout`, `loadTimeout`, `maxAge`. La conversión a segundos ocurre solo en el borde donde se escribe el `max-age` de la cookie (`createPersist`, `createNextInstance`, `NextI18nProvider` si aplica) y en cualquier `cookies().set`.
- No se renombran las opciones (`maxAge` se queda); la unidad se dice en el JSDoc y en `i18n.md`.
- `lib/defaults/index.ts` exporta `DEFAULT_RESOLVE_TIMEOUT = 1_500`, `DEFAULT_LOAD_TIMEOUT = 5_000`, `DEFAULT_MAX_AGE = 31_536_000_000`, `DEFAULT_COOKIE_NAME = 'locale'`; las demás constantes sueltas desaparecen.
- Los JSDoc de campo de interfaces son la excepción permitida por la regla (JSDoc de API pública); el texto va en español y cada campo lleva `@default`.
- `init` solo escribe plantillas nuevas: no toca un `config.ts` existente.
