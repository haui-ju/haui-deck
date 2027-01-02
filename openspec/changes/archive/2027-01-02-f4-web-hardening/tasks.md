## 1. Especificación

- [x] 1.1 Delta `web-package` de F4.79 (verificación: `openspec validate f4-web-hardening`)

## 2. Librería

- [x] 2.1 `sharedState` versionado, reinicios versionados, forma por defecto y `validate` (verificación: `pnpm -C project/libs/packages/web test`)
- [x] 2.2 Tiempos y `config` (`undefined` restaura, inválidos lanzan), `onSubscribeError` restaurable (verificación: `pnpm -C project/libs/packages/web test`)
- [x] 2.3 Rechazos async, `answer` por token, nombres no string, copia con `includeSelf`, `subscribe` sin función (verificación: `pnpm -C project/libs/packages/web test`)
- [x] 2.4 Pruebas de regresión con pestañas de mentira y entregas mezcladas (verificación: fallan contra el código anterior)

## 3. Documento y cierre

- [x] 3.1 `docs/usage/web/broadcast-channel.usage.md` con el contrato nuevo
- [x] 3.2 `openspec validate f4-web-hardening` y `pnpm -C project/libs check`
