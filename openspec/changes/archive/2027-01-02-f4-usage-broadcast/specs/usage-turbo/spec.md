## ADDED Requirements

### Requirement: Sincronía entre pestañas en turbo
`apps/web` (cookie) SHALL tener `@haui-ju/web`, `I18nAppProvider` con `broadcast`, el carrito de ejemplo y `src/instrumentation-client.ts`; `apps/docs` (URL) SHALL tener la dependencia, `I18nAppProvider` y la config cargada, sin carrito y sin cambiar el idioma entre pestañas. Las skills `deck-front-web` MUST estar instaladas en la raíz del monorepo (`.claude/skills`).

#### Scenario: Build del monorepo
- **WHEN** se ejecuta `pnpm build --force` en `project/usage/turbo`
- **THEN** `web` y `docs` compilan sin errores y `pnpm check-types` pasa

#### Scenario: Docs en modo URL
- **WHEN** se ejecuta `/deck-front-i18n add-broadcast-channel --app docs`
- **THEN** sale 0, `status` es `url` y no cambia ningún archivo
