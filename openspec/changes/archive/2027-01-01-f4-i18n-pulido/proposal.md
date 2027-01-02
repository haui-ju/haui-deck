## Why

F4.65. Decisión de Fer: implementar todas las recomendaciones para dejar la librería completa en React y Next antes de publicar la 2.0.0.

## What Changes

- **Plurales**: en una entrada de selección, cuando el argumento es un número, tras probar las reglas numéricas (`=`, `!=`, `<`, `<=`, `>`, `>=`, en orden) y las claves exactas, se prueba la categoría de `Intl.PluralRules(idioma activo).select(valor)` (`zero`, `one`, `two`, `few`, `many`) y por último `other`. Con un argumento de texto no se usan categorías (las selecciones por valor como `book`/`library` no cambian). Los tipos aceptan esas claves.
- **Regla `!=`**: `'!=12': '…'`.
- **`sync`/`apply`**: si la entrada del idioma por defecto usa categorías de plural, cada idioma traducido debe tener todas las de `Intl.PluralRules(idioma).resolvedOptions().pluralCategories` (más `other`); `status` las informa en `pending` y `apply` rechaza una traducción incompleta o con categorías que el idioma no usa.
- **Next**: `localePath` se exporta desde `@haui-ju/i18n/next` (uso en servidor). `i18n.md` documenta: `generateStaticParams` de segmentos hijos sin utilidad (Next lo repite por idioma), `redirect(localePath(await lang(), '/x'))` en server components y `redirect(localePath(locale, '/x'))` en server actions pasando el idioma (con `bind`), porque `next/root-params` no funciona en actions ni route handlers.
- **Selector accesible**: la plantilla de `locale.map.ts` agrega `lang` y `dir` (con `directionOf`) a cada idioma; `directionOf` se exporta desde la entrada principal si aún no lo está; el `LocaleSwitch` de las apps de `usage` usa `<label>` y `lang`/`dir` en cada `<option>`; `i18n.md` lo exige.
- **`init`**: la plantilla de `config.ts` incluye `dev: true, // TODO: leer de tu entorno`.

## Capabilities

### Modified Capabilities
- `i18n-package`, `front-i18n`

## Impact

`project/libs/packages/i18n` (translate, tipos, exports de next), `suit/front/deck-front-i18n` (init, status, apply), `suit/front/deck-front-rules/assets/rules/i18n.md`, `project/usage/*` (locale.map.ts, LocaleSwitch), pruebas y changeset.
