## Why

El código de las librerías (la lib `Api`, el i18n…) viajaba dentro de la skill que lo usaba: `npx skills add` copiaba todo a `.claude/skills/` de cada proyecto aunque no se usara, no había un manifiesto de dependencias común y nadie las instalaba (solo se avisaban). Una librería como `arrow.ts` necesita paquetes en el proyecto destino. Fer eligió un catálogo con una skill que mueve, trayendo los archivos de GitHub bajo demanda.

## What Changes

- **Catálogo** `suit/libs/<nombre>/` con `lib.json` (descripción, versión, dependencias, archivos `from` → `to`, `requires`, `needs`, `notes`) y `files/`. Entran `api` (antes en `deck-front-core-make`, ahora con su prueba) e `i18n` (antes en `deck-front-i18n`: librería, hook y tests de arquitectura).
- **Skill `deck-core-add`** (`/deck-core-add <lib>`): `list`, `plan` (sin escribir) y `apply --install | --no-install`; propone las dependencias que faltan y no instala sin aprobación (sin una de las dos opciones se niega); detecta pnpm, yarn, bun o npm; copia sin pisar ediciones (lock por hash en `.haui-deck/libs.lock.json`); resuelve `requires`; valida el manifiesto.
- **Origen:** `github:haui-ju/haui-deck` en `main` por defecto (clon parcial de solo `suit/libs`), configurable con `--source`/`--ref` o `catalog` en el config; una carpeta local sirve para desarrollar y probar.
- `deck-front-core-make` y `deck-front-i18n` ya no llevan archivos de librería: piden `/deck-core-add api` e `i18n`; `i18n install` solo genera `locales.ts`.

## Features

Implementa F4.6 (MVP4, adelantada) con las librerías `api` e `i18n`.

## Out of scope

- Migrar a `suit/libs` las configuraciones y tests de `deck-front-tooling` y las plantillas de `deck-front-core-make`.
- Las librerías pendientes (arrow, web workers, fflate, howler, validadores): F4.2–F4.5 y F4.9.
- Versionado fino por tag de cada librería (hoy se fija con `--ref`).
