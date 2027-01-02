## 1. Especificación

- [x] 1.1 Fila F4.71 en `docs/ROADMAP.md` y delta de `i18n-package`

## 2. Implementación y pruebas

- [x] 2.1 `LatestNavigation` con espera configurable y `NextI18nProvider` la usa en modo cookie; pruebas que fallaban antes del arreglo
- [x] 2.2 E2E: `adversarial.spec.ts:144` y `i18n-apps.spec.ts:476` con `--repeat-each 20`, ráfaga URL `adversarial.spec.ts:431` y suite i18n completa

## 3. Cierre

- [x] 3.1 `pnpm -C project/libs check`, `pnpm test` y `openspec validate f4-i18n-cookie-burst`
