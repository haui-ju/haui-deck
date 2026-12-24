## Why

Al cambiar de idioma la página debe declararlo (`<html lang>`, WCAG 3.1.1) y la primera visita debería respetar el idioma del navegador. Fer aprobó ambas cosas; el formato de moneda y fecha en el diccionario se descartó.

## What Changes

- Claves opcionales `detect` y `htmlLang` en `libs.i18n` (verdaderas por defecto, deben ser booleanas); `install` las escribe como `DETECT` y `HTML_LANG` en `lib/i18n/locales.ts`.
- `detect`: sin idioma guardado, el idioma inicial es el del navegador si está en `locales` (coincidencia exacta o por idioma); lo guardado manda.
- `htmlLang`: `<html lang>` se actualiza al arrancar y al cambiar de idioma.
- Pruebas de la plantilla independientes de los idiomas del config (`LOCALES`/`MAIN_LOCALE`), con pruebas de `detect` y `<html lang>`; Playwright con `locale: 'es-ES'` y casos F-10 a F-13.
- `i18n.md` documenta las dos claves.

## Features

Precisa F2.12 (MVP2, adelantada).

## Out of scope

- Formato de moneda, fecha o número dentro del diccionario (descartado por Fer).
