## 1. Especificación

- [x] 1.1 Delta en `specs/usage-backend/spec.md` (MODIFIED del requisito de CORS si existe, copiando completo; si no, ADDED)

## 2. Implementación

- [x] 2.1 CORS del backend; rebuild
- [x] 2.2 `playwright.config.ts` (`es-ES` en `nextjs`), `nextjs.spec.ts`, `react.spec.ts`
- [x] 2.3 `adversarial.spec.ts` con `test.fixme` en los casos pendientes; README

## 3. Cierre

- [x] 3.1 `npx playwright test` (general), `-c playwright.i18n.config.ts` y `-c playwright.adversarial.config.ts` en verde (salvo los `fixme`); `openspec validate f4-usage-e2e-fix`
