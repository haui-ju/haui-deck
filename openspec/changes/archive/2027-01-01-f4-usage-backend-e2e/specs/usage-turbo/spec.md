## ADDED Requirements

### Requirement: Apps de turbo conectadas al backend de i18n
`apps/web` SHALL resolver el idioma en el servidor con `GET /v1/me` (sesión de la cookie `sid`) y guardarlo con un server action que valida el idioma y hace `PATCH /v1/me/locale`; `apps/docs` SHALL guardarlo con el mismo `PATCH` al cambiar de idioma y no llamar a `GET /v1/me`.

#### Scenario: web usa el idioma del backend
- **WHEN** la sesión tiene guardado `en` y se pide `/` en `web` con `Accept-Language: es`
- **THEN** la respuesta es `<html lang="en">`

#### Scenario: docs guarda al cambiar
- **WHEN** el usuario cambia de `/es` a `/en` en `docs`
- **THEN** la URL cambia a `/en` y el backend guarda `en` con una sola llamada
