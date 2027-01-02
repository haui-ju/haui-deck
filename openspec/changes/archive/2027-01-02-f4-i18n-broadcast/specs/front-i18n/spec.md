## MODIFIED Requirements

### Requirement: Modos de la skill
`/deck-front-i18n` SHALL aceptar `init`, `sync` o `add-broadcast-channel` como argumento; sin argumento SHALL comportarse como `sync`. `generate` MUST NOT ser un argumento de la skill; el comando `generate` de `i18n.mjs` SHALL seguir existiendo para uso interno.

#### Scenario: Sin argumento
- **WHEN** se invoca `/deck-front-i18n` sin argumentos
- **THEN** valida, traduce lo pendiente y resuelve estados como `sync`

#### Scenario: Argumento init
- **WHEN** se invoca `/deck-front-i18n init`
- **THEN** crea las plantillas y no traduce ni genera `generated.ts`

#### Scenario: Argumento add-broadcast-channel
- **WHEN** se invoca `/deck-front-i18n add-broadcast-channel`
- **THEN** ejecuta solo ese comando del script y no traduce ni genera nada

## ADDED Requirements

### Requirement: I18nAppProvider creado por init
`init` SHALL crear siempre `<src>/providers/I18nAppProvider.tsx` (React, Next en modo cookie y Next en modo URL) sin pisarlo si existe (`exists`): en React envuelve `I18nProvider i18n={i18n}` de `@haui-ju/i18n/react` con `children`; en Next es `type Props = ComponentProps<typeof I18nProvider>` de `@haui-ju/i18n/next/client` y no lleva `'use client'` ni `broadcast`. Los pasos de `next` SHALL indicar que `main.tsx` (Vite) y el layout (Next) usan `I18nAppProvider` de `@providers/I18nAppProvider` y SHALL incluir la nota fija del alias `@providers/*` → `<src>/providers/*`.

#### Scenario: React
- **WHEN** se ejecuta `init` en una app Vite
- **THEN** `src/providers/I18nAppProvider.tsx` se crea con `I18nProvider i18n={i18n}` y `next` pide usarlo en `src/main.tsx` y declarar `@providers/*`

#### Scenario: Next
- **WHEN** se ejecuta `init --routing cookie` o `--routing url`
- **THEN** el provider se crea sin `'use client'` y `next` indica `<I18nAppProvider {...i18n}>` en el layout

#### Scenario: Archivo editado
- **WHEN** `I18nAppProvider.tsx` ya existe con otro contenido
- **THEN** `files` lo marca `exists` y no se modifica

### Requirement: add-broadcast-channel
`i18n.mjs add-broadcast-channel` SHALL, en este orden: (0) salir con 1 si falta `<src>/i18n/config.ts`; (1) si el config tiene `routing` (modo URL), imprimir un texto fijo que explica que broadcast no cambia nada (cada pestaña sigue su URL), salir con 0 y no modificar nada; (2) detenerse con 1, sin modificar nada, en el primer paso que falte, con `guide` fija que lista los pasos que quedan con su comando exacto: `@haui-ju/web` ausente del `package.json` de la app (`/deck-core-add web`), la skill `deck-front-web` no instalada en `.claude/skills/` del proyecto ni en `~/.claude/skills/` (`npx skills add haui-ju/haui-deck/suit/front --skill deck-front-web -a claude-code -y`), y `<src>/web/broadcast-channel/config.ts` ausente (`/deck-front-web init broadcast-channel`); (3) conectar: en Next (cookie) reescribir `<src>/providers/I18nAppProvider.tsx` a la versión con `'use client'`, `Broadcast`, `Omit<…, 'broadcast'>` y `broadcast={Broadcast}` solo si es la versión de `init` (si falta, lo crea; si es la versión con broadcast, no cambia nada; si otro, lo rechaza con 1 y muestra las 4 ediciones a mano), y en Vite agregar `import { Broadcast } from '@haui-ju/web/broadcast-channel';` y `broadcast: Broadcast,` al `createI18n({…})` de `<src>/i18n/config.ts` (o rechazar con 1 y las 2 ediciones si no hay esa llamada o ya hay otra opción `broadcast`). Repetirlo SHALL informar `status: "already"` (texto fijo "Ya conectado") sin cambiar archivos. Los textos MUST estar escritos en el script y la skill MUST mostrarlos tal cual. Con `--app` en un Turborepo SHALL trabajar sobre esa app, buscando la skill en el proyecto raíz.

#### Scenario: Falta el paquete
- **WHEN** `@haui-ju/web` no está en el `package.json`
- **THEN** sale con 1, `guide` lista los 3 pasos empezando por `/deck-core-add web` y no cambia ningún archivo

#### Scenario: Falta la skill
- **WHEN** el paquete está y `deck-front-web` no está en el proyecto ni en `~/.claude/skills`
- **THEN** `guide` empieza por el comando `npx skills add haui-ju/haui-deck/suit/front --skill deck-front-web -a claude-code -y` y sigue con `/deck-front-web init broadcast-channel`

#### Scenario: Falta el config de web
- **WHEN** paquete y skill están y falta `src/web/broadcast-channel/config.ts`
- **THEN** `guide` trae solo `/deck-front-web init broadcast-channel`

#### Scenario: Modo URL
- **WHEN** `config.ts` tiene `routing`
- **THEN** sale con 0, imprime el texto fijo, `files` va vacío y no cambia nada aunque falten los pasos

#### Scenario: Next conecta
- **WHEN** todo está y `I18nAppProvider.tsx` es el de `init`
- **THEN** queda igual al de `assets/I18nAppProvider.next.broadcast.tsx.tmpl` y la segunda vez dice `already`

#### Scenario: Next editado
- **WHEN** `I18nAppProvider.tsx` tiene otro contenido
- **THEN** sale con 1, lista las 4 ediciones y no lo toca

#### Scenario: Vite conecta
- **WHEN** todo está en una app Vite
- **THEN** `src/i18n/config.ts` tiene el import y `broadcast: Broadcast,` al final del objeto de `createI18n`, y la segunda vez dice `already`

#### Scenario: Vite sin createI18n
- **WHEN** `config.ts` no tiene `createI18n({` o ya trae otro `broadcast`
- **THEN** sale con 1, muestra las 2 ediciones y no lo modifica

#### Scenario: Turborepo
- **WHEN** se usa `--app web` y la skill está en el `.claude/skills/` de la raíz
- **THEN** valida el `package.json` de `apps/web` y conecta sus archivos
