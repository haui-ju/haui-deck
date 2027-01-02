# tooling-journey Specification

## Purpose

TBD - created by archiving change f4-tooling-journey. Update Purpose after archive.

## Requirements

### Requirement: tests de arquitectura que aceptan lo que el deck genera
Los tests instalados en `tests/architecture/` SHALL resolver los alias `@i18n`, `@i18n-app`, `@web`, `@providers` y `@broadcast-state` además de los 6 de ámbito; `no-comments` MUST aceptar `// Generado por …` como primera línea; `one-main-symbol` MUST NOT revisar `src/i18n/**` ni los archivos de convención de Next (`app/**/{layout,page,loading,error,not-found,template,default,route}`, `proxy.ts`, `instrumentation-client.ts`, `next.config.*`), que tampoco necesitan consumidor; `src/app` de Next MUST NOT contar como la capa `app`.

#### Scenario: alias del deck
- **WHEN** un archivo importa `@broadcast-state/cartState`
- **THEN** `tests/architecture/support.ts` lo resuelve a `src/broadcast-state/cartState.ts`

#### Scenario: archivos de Next e i18n
- **WHEN** `src/app/[lang]/layout.tsx` exporta `metadata` y un componente, o `src/i18n/generated.ts` empieza con `// Generado por /deck-front-i18n`
- **THEN** ni `one-main-symbol`, ni `no-comments`, ni `exports-have-consumer` lo reportan

### Requirement: plantillas estrictas
Las plantillas de `tests/architecture/` SHALL compilar con `strict`, `noUncheckedIndexedAccess` y `noImplicitAny`.

#### Scenario: compilación
- **WHEN** se renderizan las plantillas y se ejecuta `tsc` con esas opciones
- **THEN** sale con código 0

### Requirement: aviso de apps en Turborepo
`/deck-front-tooling` sin `--app` en un Turborepo SHALL imprimir en `warnings` un texto fijo con las apps que tocará y cómo limitarlo (`--app <nombre>`) y `missingByApp` con las dependencias que falta a cada app.

#### Scenario: app fuera del deck
- **WHEN** el workspace tiene `web` y `docs` y `docs` no declara `oxc-parser` ni `vitest`
- **THEN** `warnings[0]` nombra `web, docs` y `--app <nombre>`, y `missingByApp.docs` incluye `oxc-parser` y `vitest`

### Requirement: `.oxlintrc.json` existente
Si el proyecto ya tiene un `.oxlintrc.json` distinto, el tooling SHALL dejarlo `skipped` e imprimir un aviso fijo con el archivo del deck y el comando `/deck-front-tooling --force` para sobrescribir.

#### Scenario: Vite 8
- **WHEN** existe `.oxlintrc.json` en la raíz de la app
- **THEN** `results[".oxlintrc.json"]` es `skipped` y `warnings` contiene el aviso

### Requirement: guía de alias unificada
El tooling y `deck-front-web` SHALL imprimir la lista completa de alias del estándar y los fragmentos exactos de `paths`; con un `tsconfig.json` solution-style (solo `references`) MUST apuntar a `tsconfig.app.json` y a `resolve.alias` de `vite.config.ts`; en un Turborepo el ejemplo MUST NOT usar `@core`.

#### Scenario: Vite solution-style
- **WHEN** `tsconfig.json` solo tiene `references` y existe `tsconfig.app.json`
- **THEN** el aviso nombra `tsconfig.app.json` y `vite.config.ts` con `resolve: { alias: … }`

### Requirement: mensaje de aprobación
Con el config ya creado y sin aprobar, `haui-config.mjs` SHALL pedir solo "revisa las rutas y ejecuta /deck-core-init approve"; sin config, la guía completa. Todas las copias MUST ser idénticas.

#### Scenario: config sin aprobar
- **WHEN** `.haui-deck/config.yaml` existe con `paths.approved: false`
- **THEN** el error contiene `revisa las rutas y ejecuta /deck-core-init approve` y no `/deck-core-init y,`

### Requirement: notas del catálogo con `{app}`
Las notas de `deck-core-add` SHALL sustituir `{app}` por ` --app <nombre>` cuando hay una app resuelta en un Turborepo y por nada en los demás casos.

#### Scenario: catálogo real en Turborepo
- **WHEN** `plan i18n --app admin`
- **THEN** la nota dice `/deck-front-i18n init --app admin y luego /deck-front-i18n sync --app admin.`

### Requirement: documentación al día
`docs/usage/web/broadcast-channel.usage.md` SHALL mostrar `broadcast-state/cartState.ts` exportando solo `cartState` y no decir que falta implementarlo; el README SHALL mencionar `add-broadcast-channel` en la fila de `deck-front-i18n`.

#### Scenario: estado del carrito
- **WHEN** se lee el ejemplo del archivo de estado
- **THEN** tiene un único `export` y los componentes escriben con `cartState.set(...)`
