## 1. Librería y skill

- [x] 1.1 `DETECT` y `HTML_LANG` en `locales.ts`; detección del idioma del navegador y sincronización de `<html lang>` en `I18n`; validación booleana del config (F2.12). Verificar: pruebas de `I18n` y `tests/front-rules/i18n.test.mjs`.

## 2. Regla e integración

- [x] 2.1 `i18n.md` con la tabla de claves; pruebas de la plantilla independientes de los idiomas del config. Verificar: vitest (39).
- [x] 2.2 Playwright con `locale: 'es-ES'` y casos de detección, `<html lang>` y idioma sin traducción. Verificar: 18 casos en verde.
