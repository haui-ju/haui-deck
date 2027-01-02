# web-skill Specification

## Purpose

TBD - created by archiving change f4-web-skill. Update Purpose after archive.

## Requirements

### Requirement: init broadcast-channel
`/deck-front-web init broadcast-channel` SHALL crear `src/web/broadcast-channel/channels.type.ts` (`Channels` y `Namespaces` vacías y `export {}`) y `config.ts` (`Broadcast.config` con los tiempos por defecto y `onSubscribeError`) con estado `new`, `same` o `exists`; MUST NOT pisar un archivo distinto de la plantilla.

#### Scenario: app Vite
- **WHEN** se ejecuta `init broadcast-channel` en una app con `react`, `vite` y `@haui-ju/web`
- **THEN** existen `src/web/broadcast-channel/channels.type.ts` y `config.ts` y `src/main.tsx` empieza con el import

#### Scenario: segunda ejecución
- **WHEN** se repite el comando
- **THEN** los archivos salen `same`, `load` sale `same` y ningún archivo cambia

### Requirement: carga de la config
Vite SHALL recibir `import '@web/broadcast-channel/config';` como primera línea de `src/main.tsx`; Next, `src/instrumentation-client.ts` creado o con esa línea agregada. Una segunda ejecución MUST NOT cambiar nada.

#### Scenario: Next
- **WHEN** se ejecuta el comando en una app Next con `@haui-ju/web`
- **THEN** existe `src/instrumentation-client.ts` con el import

### Requirement: guía de dependencias
Si el `package.json` de la app no tiene `@haui-ju/web`, el script SHALL salir con código 1 sin escribir nada e imprimir la guía fija con el comando `/deck-core-add web`. Un nombre de API desconocido MUST salir con 1 y listar las soportadas (`broadcast-channel`). Una app sin `src/` MUST rechazarse.

#### Scenario: falta el paquete
- **WHEN** el `package.json` no declara `@haui-ju/web`
- **THEN** sale 1, `guide` contiene `/deck-core-add web` y no existe `src/web/`

### Requirement: notas fijas
El script SHALL imprimir como `notes` los alias `@web/*`, `@broadcast-state/*` y `@providers/*` y dónde viven los `sharedState` (`broadcast-state/` por ámbito, vista como mínimo).

#### Scenario: notas
- **WHEN** `init` termina bien
- **THEN** `notes` contiene los alias y la ubicación de `broadcast-state/`

### Requirement: catálogo y reglas
`project/libs/catalog/web.json` SHALL ser de tipo `package` con `@haui-ju/web` y notas con `npx skills add haui-ju/haui-deck/suit/front --skill deck-front-web -a claude-code -y` y `/deck-front-web init broadcast-channel`. `web.md` y `architecture.md` SHALL documentar `src/web/`, `src/providers/` y `broadcast-state/`.

#### Scenario: plan web
- **WHEN** se ejecuta `/deck-core-add plan web`
- **THEN** la librería es de tipo `package`, sin archivos, con esas notas

### Requirement: guía con --app y orden de comprobaciones
En un Turborepo la guía fija de `web.mjs` SHALL incluir `--app <nombre>` en `/deck-core-add web` y en el comando de reintento. El script MUST comprobar el tipo de app antes que el paquete: con un `package.json` sin `next` ni `react` y `vite`, informa que el tipo no se detecta sin pedir `@haui-ju/web`.

#### Scenario: guía en Turborepo
- **WHEN** falta `@haui-ju/web` en `apps/admin`
- **THEN** `guide` contiene `/deck-core-add web --app admin` y `/deck-front-web init broadcast-channel --app admin`
