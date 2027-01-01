# usage-turbo Specification

## Purpose

TBD - created by archiving change f4-usage-turbo. Update Purpose after archive.

## Requirements

### Requirement: Monorepo Turborepo de pruebas
`project/usage/turbo` SHALL ser un monorepo creado con `create-turbo` (pnpm) con las apps `web` y `docs`, sin repositorio git anidado, y con `.haui-deck/config.yaml` en la raíz con `workspace.tool: turborepo`, `workspace.apps` y `packages.approved`.

#### Scenario: Estructura y config
- **WHEN** se lista `project/usage/turbo`
- **THEN** existen `apps/web`, `apps/docs`, `.haui-deck/config.yaml` con `workspace` y `packages`, y no existe `.git`

#### Scenario: Build del monorepo
- **WHEN** se ejecuta `pnpm build` en la raíz
- **THEN** `web` y `docs` compilan sin errores

### Requirement: apps/web con idioma por cookie
`apps/web` SHALL servir en el puerto 5194 con `@haui-ju/i18n` enlazado por `link:`, idiomas `es` y `en`, una vista con diccionario, un `LocaleSwitch` y `<html lang dir>`; `resolve` devuelve `undefined` y `save` es un stub.

#### Scenario: Idioma por Accept-Language
- **WHEN** se pide `/` con `Accept-Language: es`
- **THEN** la respuesta tiene `<html lang="es" dir="ltr">` y el título en español

### Requirement: apps/docs con idioma en la URL
`apps/docs` SHALL usar `app/[lang]`, `proxy.ts`, `generateStaticParams` y `alternates`, con las rutas `/es` y `/en` estáticas.

#### Scenario: Redirección sin idioma
- **WHEN** se pide `/` sin idioma en la URL
- **THEN** responde 307 a `/es` o `/en` según la cookie o `Accept-Language`

#### Scenario: Rutas estáticas
- **WHEN** se ejecuta `next build` en `docs`
- **THEN** `/es` y `/en` aparecen como SSG
