## Why

La librería guardaba el idioma con `localStorage` a mano (lectura, escritura, `try/catch` y lista de suscriptores). Se evaluó `useLocalStorage` de `usehooks-ts`, pero es un hook de React y el idioma debe leerse antes del primer render y fuera de React. zustand ya forma parte del stack.

## What Changes

- El idioma activo es un store de zustand vanilla con `persist` (clave `locale`); se valida contra `LOCALES` al recuperarlo y se usa un respaldo en memoria si no hay `localStorage`. `getLocale` y `subscribe` salen del store y desaparecen la lista de suscriptores y el acceso manual.
- `/deck-front-i18n install` informa en `missing` las dependencias que el proyecto no declara (`zustand`, `react`).
- `i18n.md` documenta la persistencia.

## Features

Precisa F2.12 (MVP2, adelantada).

## Out of scope

- Instalar dependencias automáticamente.
- `usehooks-ts`: puede entrar en el catálogo de hooks (F4), escondida tras un hook propio.
