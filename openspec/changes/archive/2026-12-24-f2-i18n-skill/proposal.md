## Why

La regla de i18n (F2.10) estaba aprobada pero no existía ni la librería, ni el hook, ni la skill que genera los idiomas. Fer pidió ver un ejemplo funcionando y que un idioma inválido detenga todo antes de escribir.

## What Changes

- Skill `deck-front-i18n` (suit `front`): `check`, `status`, `apply` e `install` en un script sin dependencias.
- Valida `libs.i18n` antes de cualquier comando: idioma inexistente (`xx`), repetido, región inexistente (`en-ZZ`), `main` fuera de `locales` o falta de la clave; con un error no escribe nada.
- Plantillas `lib/i18n` (clase `I18n`, tipos) y `hooks/useT` con tipado de claves, variables y selección, más su prueba en `__test__/`.
- Regenerado incremental: lock por clave; traduce solo claves nuevas o cambiadas, borra las sobrantes, respeta las correcciones a mano y reporta conflictos; valida que se conserven los `{valores}` y las reglas antes de escribir.
- `.prettierignore` del tooling ignora `*.locale.ts` e `i18n/index.ts` (generados).

## Features

Implementa F2.11 y F2.12 (MVP2, adelantadas).

## Out of scope

- Detección de textos literales en el JSX cuando i18n está activo.
- Formateo de fechas, números y monedas por idioma.
