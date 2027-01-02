## 1. Especificación

- [x] 1.1 Fila F4.69 en `docs/ROADMAP.md` y delta de `i18n-package`

## 2. Implementación y pruebas

- [x] 2.1 `lib/latestNavigation` con sus pruebas (verificación: `pnpm -C project/libs check`)
- [x] 2.2 `NextI18nProvider` navega con `LatestNavigation` en el modo URL; pruebas de la ráfaga que fallaban antes del arreglo
- [x] 2.3 E2E: ráfaga con `--repeat-each 20` en nextjs-url y turbo docs, y las suites adversarial, i18n y final

## 3. Cierre

- [x] 3.1 `pnpm -C project/libs check`, `pnpm test` y `openspec validate f4-i18n-url-burst`
