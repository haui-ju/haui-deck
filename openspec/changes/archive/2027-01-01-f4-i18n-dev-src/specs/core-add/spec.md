## MODIFIED Requirements
### Requirement: Librerías en la app de un Turborepo
Con `workspace` en el config, `plan` y `apply` SHALL trabajar sobre la app resuelta (`--app`, o la carpeta donde se ejecuta) y fallar listando las apps si no pueden decidirla o si `--app` no existe: las dependencias que faltan SHALL leerse del `package.json` de la app y SHALL instalarse con el directorio de la app como `cwd`; los archivos de copia SHALL ir a `<app>/src/<carpeta>` (`lib`, `hooks`, `components`, `views`, `store`; una app con `app/` en su raíz y sin `src/` se rechaza con el paso a seguir) y los de `core` a `<packages.core>/src` (exige `packages.approved`; sin `packages.core` imprime `{ missing, suggestion }`); el `.npmrc`, el gestor y el candado SHALL ser los de la raíz, con el candado por app (`<app>:<lib>`).

#### Scenario: Plan desde una app
- **WHEN** se ejecuta `plan x` desde `apps/web` y `x` trae `src/lib/x/a.ts`, `src/hooks/useX.ts` y `src/core/instances/index.ts`
- **THEN** los destinos son `apps/web/src/lib/x/a.ts`, `apps/web/src/hooks/useX.ts` y `packages/core/src/instances/index.ts`, e informa `app: web`

#### Scenario: App sin src
- **WHEN** `apps/web` tiene `app/` en su raíz y no `src/`
- **THEN** el comando falla con un mensaje que explica mover `app/` a `src/app/` y ajustar los alias del `tsconfig`, y no mueve ni copia archivos

#### Scenario: Apply con --app
- **WHEN** se ejecuta `apply x --app admin --install` desde la raíz
- **THEN** se copia `apps/admin/src/lib/x/a.ts`, no existe `apps/web/src/lib/x/a.ts` y `.haui-deck/libs.lock.json` tiene la clave `admin:x`

#### Scenario: Dependencia ya declarada en la app
- **WHEN** `apps/web/package.json` declara `zustand`
- **THEN** `plan x --app web` no la lista como faltante

#### Scenario: Sin app
- **WHEN** se ejecuta desde la raíz sin `--app`
- **THEN** falla pidiendo `--app` y listando las apps

#### Scenario: App inexistente
- **WHEN** se usa `--app nada`
- **THEN** el error nombra `nada` y lista las apps

#### Scenario: Core sin ruta
- **WHEN** hay `workspace`, falta `packages.core` y la librería trae archivos de `core`
- **THEN** el error es un JSON con `missing: "core"` y `suggestion: "packages/core"`
