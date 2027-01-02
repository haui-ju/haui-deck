## 1. Especificación

- [x] 1.1 Delta `i18n-package` de F4.89 (verificación: `openspec validate f4-i18n-burst-regression`)

## 2. Librería

- [x] 2.1 `LatestNavigation` con calma de 100 ms para elecciones pegadas y para la persecución (verificación: `pnpm -C project/libs/packages/i18n test`; las pruebas nuevas fallan contra el código anterior)

## 3. Verificación y cierre

- [x] 3.1 Reconstruir, reiniciar nextjs y turbo, `--repeat-each 20` de la ráfaga, `playwright.adversarial.config.ts` y `playwright.broadcast.config.ts` en verde
- [x] 3.2 `openspec validate f4-i18n-burst-regression` y `pnpm -C project/libs check`
