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

### Requirement: Apps de turbo conectadas al backend de i18n
`apps/web` SHALL resolver el idioma en el servidor con `GET /v1/me` (sesión de la cookie `sid`) y guardarlo con un server action que valida el idioma y hace `PATCH /v1/me/locale`; `apps/docs` SHALL guardarlo con el mismo `PATCH` al cambiar de idioma y no llamar a `GET /v1/me`.

#### Scenario: web usa el idioma del backend
- **WHEN** la sesión tiene guardado `en` y se pide `/` en `web` con `Accept-Language: es`
- **THEN** la respuesta es `<html lang="en">`

#### Scenario: docs guarda al cambiar
- **WHEN** el usuario cambia de `/es` a `/en` en `docs`
- **THEN** la URL cambia a `/en` y el backend guarda `en` con una sola llamada
