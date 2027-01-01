## MODIFIED Requirements

### Requirement: Apps conectadas al backend de i18n
Las apps `react`, `nextjs-url` y `turbo` (`web` y `docs`) SHALL identificarse ante el backend con la cabecera `x-session` tomada de la cookie `sid` y, si no existe, con el usuario simulado `usr_1` (la misma sesión en dos navegadores son dos dispositivos del mismo usuario). `nextjs` SHALL funcionar solo con la cookie, sin backend. Las apps con idioma en cookie y backend (`react` y `turbo/web`) SHALL leerlo con `GET /v1/me` en `resolveLocale` (con `signal`) y guardarlo con `PATCH /v1/me/locale` en `saveLocale`; las apps con idioma en la URL (`nextjs-url` y `turbo/docs`) SHALL guardarlo con `PATCH` y no llamar a `GET /v1/me`. `resolveLocale` y `saveLocale` SHALL vivir en `src/i18n/actions/` (server actions en las apps de Next). Cada selector de idioma SHALL mostrar un botón `data-testid="pending"` mientras el idioma esté pendiente de guardar, que llama a `retrySave()`.

#### Scenario: Idioma guardado en el backend
- **WHEN** la sesión tiene guardado `en` y se abre `react` o `turbo/web` con el navegador en español
- **THEN** la página se pinta en inglés

#### Scenario: Backend lento
- **WHEN** el escenario de la sesión es `slow` y se abre una app con cookie y backend
- **THEN** la página se pinta en el idioma por defecto sin esperar al backend y, al responder, pasa al idioma guardado

#### Scenario: Backend roto o idioma inválido
- **WHEN** el escenario es `fail`, `bad-locale` o `region` (`pt-BR` no está en los idiomas de la app)
- **THEN** la página se pinta en el idioma por defecto con estado 200

#### Scenario: Backend roto que se recupera
- **WHEN** el escenario es `fail` al cargar y luego vuelve a `ok` con `en` guardado
- **THEN** en pocos segundos (reintento del cliente) la página pasa a inglés

#### Scenario: Guardar al elegir
- **WHEN** el usuario elige `en` en el selector de `react`, `nextjs-url` o `turbo`
- **THEN** `GET /v1/control` muestra `locale: "en"` y `calls.locale: 1`

#### Scenario: Dos dispositivos
- **WHEN** dos contextos con el mismo `sid` abren `react` o `turbo/web` y uno elige `en`
- **THEN** el otro, al recargar (o al volver a la pestaña pasado un minuto), se pinta en inglés aunque su cookie diga `es`

#### Scenario: Backend caído al elegir
- **WHEN** se corta el backend y el usuario elige `en`
- **THEN** la página pasa a inglés, aparece el botón `pending`, la cookie `locale-pending` vale `en` y al volver el backend (botón, `online` o recarga) `GET /v1/control` muestra `locale: "en"` y el botón desaparece

#### Scenario: Sin cookie sid
- **WHEN** no existe la cookie `sid`
- **THEN** la app usa la sesión `usr_1`

#### Scenario: nextjs no llama al backend
- **WHEN** se usa `nextjs` (solo cookie) y se elige `en`
- **THEN** la cookie `locale` vale `en`, sobrevive al reload y `calls.me` y `calls.locale` de la sesión siguen en 0

#### Scenario: Apps con URL no leen el backend
- **WHEN** se abre `nextjs-url` o `turbo/docs` en cualquier ruta con idioma
- **THEN** `calls.me` de la sesión sigue en 0

### Requirement: Guion e2e común de i18n
`project/usage/e2e/tests/i18n-apps.spec.ts` SHALL ejecutar el mismo guion en un proyecto por app (`react`, `nextjs`, `nextjs-url`, `turbo-web`, `turbo-docs`), con una sesión aleatoria por caso (los demás specs que hablan con el backend también usan una sesión propia, porque `usr_1` es compartido), y `playwright.i18n.config.ts` SHALL levantar el backend (5197), `nextjs-url` (5196) y `turbo` (5194, 5193), reutilizando lo que ya esté corriendo. El guion SHALL cubrir además la sincronía entre pestañas y dispositivos, la revalidación al volver a la pestaña (con el reloj de Playwright), el backend lento o caído que se recupera y el guardado pendiente con su reintento (`retrySave`, recarga y `online`). El iframe de otro sitio con `sameSite: 'none'` SHALL probarse en `adversarial.spec.ts` si el entorno lo permite y, si no, quedar como `test.fixme` explicado.

#### Scenario: Todo el e2e de i18n
- **WHEN** se ejecuta `npx playwright test -c playwright.i18n.config.ts` sin ventana
- **THEN** todos los casos pasan

#### Scenario: Suite adversarial
- **WHEN** se ejecuta `npx playwright test -c playwright.adversarial.config.ts`
- **THEN** todos los casos pasan salvo los `test.fixme` justificados
