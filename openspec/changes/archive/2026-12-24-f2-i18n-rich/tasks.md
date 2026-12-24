## 1. Librería y hook

- [x] 1.1 Tipos `Part`, `PlainTranslator` y `Translator` con `rich`; `I18n.parts`; `useT` con `t.rich` y `getServerSnapshot` (F2.12). Verificar: `tsc` con `@ts-expect-error`, pruebas de `I18n` y de `useT`.

## 2. Skill, regla e integración

- [x] 2.1 `install` copia la prueba del hook y avisa de `react-dom`; `i18n.md` documenta `t.rich`. Verificar: `tests/front-rules/i18n.test.mjs`.
- [x] 2.2 App de ejemplo usa `t.rich` y agrega una clave con regenerado incremental. Verificar: Playwright (14) y vitest (36).
