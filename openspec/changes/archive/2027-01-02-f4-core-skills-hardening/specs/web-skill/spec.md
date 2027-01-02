## ADDED Requirements

### Requirement: guía con --app y orden de comprobaciones
En un Turborepo la guía fija de `web.mjs` SHALL incluir `--app <nombre>` en `/deck-core-add web` y en el comando de reintento. El script MUST comprobar el tipo de app antes que el paquete: con un `package.json` sin `next` ni `react` y `vite`, informa que el tipo no se detecta sin pedir `@haui-ju/web`.

#### Scenario: guía en Turborepo
- **WHEN** falta `@haui-ju/web` en `apps/admin`
- **THEN** `guide` contiene `/deck-core-add web --app admin` y `/deck-front-web init broadcast-channel --app admin`
