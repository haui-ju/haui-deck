## ADDED Requirements

### Requirement: Apps conectadas al backend de i18n
Las apps `react`, `nextjs`, `nextjs-url` y `turbo` (`web` y `docs`) SHALL identificarse ante el backend con la cabecera `x-session` tomada de la cookie `sid` (la crea la app si no existe). Las apps con idioma en cookie SHALL leerlo con `GET /v1/me` en `resolve` (con `signal`) y guardarlo con `PATCH /v1/me/locale`; las apps con idioma en la URL SHALL guardarlo con `PATCH` y no llamar a `GET /v1/me`.

#### Scenario: Idioma guardado en el backend
- **WHEN** la sesión tiene guardado `en` y se abre `react`, `nextjs` o `turbo/web` con el navegador en español
- **THEN** la página se pinta en inglés

#### Scenario: Backend lento
- **WHEN** el escenario de la sesión es `slow` y se abre una app con cookie
- **THEN** la página se pinta en el idioma por defecto sin esperar al backend

#### Scenario: Backend roto o idioma inválido
- **WHEN** el escenario es `fail`, `bad-locale` o `region` (`pt-BR` no está en los idiomas de la app)
- **THEN** la página se pinta en el idioma por defecto con estado 200

#### Scenario: Guardar al elegir
- **WHEN** el usuario elige `en` en el selector de cualquiera de las cinco apps
- **THEN** `GET /v1/control` muestra `locale: "en"` y `calls.locale: 1`

#### Scenario: Apps con URL no leen el backend
- **WHEN** se abre `nextjs-url` o `turbo/docs` en cualquier ruta con idioma
- **THEN** `calls.me` de la sesión sigue en 0

### Requirement: Guion e2e común de i18n
`project/usage/e2e/tests/i18n-apps.spec.ts` SHALL ejecutar el mismo guion en un proyecto por app (`react`, `nextjs`, `nextjs-url`, `turbo-web`, `turbo-docs`), con una sesión aleatoria por caso, y `playwright.i18n.config.ts` SHALL levantar el backend (5197), `nextjs-url` (5196) y `turbo` (5194, 5193), reutilizando lo que ya esté corriendo.

#### Scenario: Todo el e2e de i18n
- **WHEN** se ejecuta `npx playwright test -c playwright.i18n.config.ts` sin ventana
- **THEN** todos los casos pasan
