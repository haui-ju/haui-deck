## 1. Especificación

- [x] 1.1 Delta `i18n-package` de F4.82 (verificación: `openspec validate f4-i18n-versioned-sync`)

## 2. Librería

- [x] 2.1 `LocaleClock`, mensajes `{ locale, version }` en `LocaleBroadcast`, `I18n` (React) y `NextSync`, y `ask` con versión (verificación: `pnpm -C project/libs/packages/i18n test`)
- [x] 2.2 `wanted` caduca a los 10 s y `target` corrige repintados viejos en Next (verificación: `pnpm -C project/libs/packages/i18n test`)
- [x] 2.3 Cambio de idioma sin red en React: espera `online` (`OnlineRetry`) (verificación: `pnpm -C project/libs/packages/i18n test`)
- [x] 2.4 Pruebas de regresión: 300 semillas con 2 a 4 pestañas y entregas mezcladas en React y Next, mensajes inválidos y caducidad de `wanted` (verificación: fallan contra el código anterior)

## 3. Documento y cierre

- [x] 3.1 `docs/usage/i18n.usage.md` con el contrato nuevo
- [x] 3.2 `openspec validate f4-i18n-versioned-sync` y `pnpm -C project/libs check`
