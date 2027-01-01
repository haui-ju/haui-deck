## Decisiones

- **Un archivo por idioma**, no por ruta: una petición por cambio de idioma, a cambio de bajar todos los textos de ese idioma.
- El bundle importa los ámbitos con import estático (`import en_products from '@views/products/i18n/en.locale'`) y exporta `export default { '': en_app, products: en_products, … }`; así Vite y Next empaquetan un solo chunk por idioma.
- Formato y ubicación: `<src>/i18n/bundles/<idioma>.bundle.ts`, cabecera "Generado por /deck-front-i18n. No modificar.", orden de ámbitos determinista (el mismo que hoy).
- El `generated.ts` conserva el `declare module '@haui-ju/i18n'` y el idioma por defecto estático; solo cambia cómo se cargan los demás.
- `scopeReport`/`check` tratan un bundle desfasado o ausente como `generated: stale`; `tidy` borra los bundles de idiomas que salieron de `locales`.
- Sin compatibilidad: los `generated.ts` viejos se regeneran al primer `sync`/`generate`.
