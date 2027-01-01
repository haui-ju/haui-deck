## 1. Especificación

- [x] 1.1 Deltas en `specs/i18n-package/spec.md` (MODIFIED copiando completos los requisitos con todos sus escenarios; ADDED para lo nuevo)

## 2. React (lib/i18n)

- [x] 2.1 Cookie que no lanza; cargas deduplicadas; `ready()` nunca cuelga; inicial que falla → por defecto; diccionario vacío congelado
- [x] 2.2 La elección del usuario gana (`applyLate`, `start()`, `setLocale` antes de `ready()`)
- [x] 2.3 `loadTimeout` en cambios; `saveTimeout`; `report()` protegido
- [x] 2.4 Validación de la config y tipo `Loaders` estricto
- [x] 2.5 Normalización en `setLocale`; `matchLocale` más exacto y tolerante
- [x] 2.6 `Translate` y `loadScopes`: solo claves propias, `t()` nunca lanza

## 3. Next

- [x] 3.1 `createNextInstance` y `NextI18nProvider`: cookie que no lanza
- [x] 3.2 Proxy: extensiones conocidas, `/.well-known/`, validación; `Link` con `#`/`?`; mensajes de error
- [x] 3.3 `loadI18n` validada igual que `createI18n`

## 4. Cierre

- [x] 4.1 Changeset (minor), `pnpm -C project/libs check`, `pnpm test`, `openspec validate f4-i18n-robustez-2`
