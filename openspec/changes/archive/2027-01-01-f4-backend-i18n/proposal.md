## Why

F4.55. Las cuatro apps de `project/usage` necesitan un backend real para probar `resolve` (leer el idioma del usuario) y `save` (guardarlo), y escenarios de fallo reproducibles para Playwright (backend lento, roto, idioma inválido, región).

## What Changes

- Módulo `me` en `project/usage/nestjs`, con estado en memoria por sesión (cabecera `x-session`; sin cabecera, sesión `anon`):
  - `GET /v1/me` → `{ name, locale }` (idioma inicial `null`).
  - `PATCH /v1/me/locale` con `{ locale }` → guarda y devuelve `{ locale }`; 400 si el idioma no está en la lista permitida (`es`, `en`, `it`, `ja`, `pt`).
  - `POST /v1/control` con `{ scenario, ms? }` y `GET /v1/control` (estado y conteo de llamadas) para esa sesión. Escenarios de `GET /v1/me`: `ok`, `slow` (espera `ms`, 10000 por defecto), `fail` (500), `bad-locale` (devuelve `xx`), `region` (devuelve `pt-BR`).
- `GET /v1/slow?ms=` y `GET /v1/fail?status=` para contenido que tarda o falla.
- CORS para los puertos de las apps (5194, 5195, 5196, 5198, 5199) y cabecera `x-session` permitida; Swagger/OpenAPI al día.

## Capabilities

### New Capabilities
- `usage-backend`

## Impact

`project/usage/nestjs/src` (módulo nuevo, `main.ts` para CORS), su README.
