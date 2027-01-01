## MODIFIED Requirements

### Requirement: Librerías como paquete
Para una librería de tipo paquete, `plan` SHALL informar el paquete, su versión exacta, el registro, las líneas que faltan en el `.npmrc` del proyecto (el registro del scope y `_authToken=${GITHUB_TOKEN}`), sus `peers` (los `peerDependencies` no opcionales del paquete que la app no declara, con la versión del peer) y si hay token, sin leer ni mostrar su valor: `tokenSet` SHALL ser verdadero si `GITHUB_TOKEN` está definido o si el `.npmrc` del proyecto o `~/.npmrc` ya traen un `_authToken` del registro con valor (una línea `${VAR}` cuenta solo si `VAR` existe). Si ya hay un `_authToken` en esos `.npmrc`, `plan` MUST NOT pedir la línea `${GITHUB_TOKEN}` (pnpm avisa en cada comando si la variable no existe). `apply` SHALL negarse sin `--install` o `--no-install` cuando falte el paquete o algún peer; con `--install` SHALL agregar solo las líneas faltantes del `.npmrc`, ejecutar el gestor con versión exacta para el paquete (`--save-exact` en pnpm y npm, `--exact` en yarn y bun) y otro comando para los peers con la versión que declaran; con `--no-install` no SHALL tocar el `.npmrc` y SHALL dejar el paquete y los peers en `pendingDependencies`. Un paquete ya declarado con la misma versión no SHALL volver a pedirse; con otra, SHALL proponerse. Un manifiesto cuyo `package` no coincide con `packages/<nombre>/package.json` MUST rechazarse.

#### Scenario: Plan de un paquete
- **WHEN** el proyecto no tiene `.npmrc` y se ejecuta `plan arrow`
- **THEN** informa `@haui-ju/arrow` en su versión exacta, las dos líneas faltantes del `.npmrc` y no pide rutas aprobadas

#### Scenario: Instalación con versión exacta
- **WHEN** se ejecuta `apply arrow --install` con pnpm
- **THEN** ejecuta `pnpm add --save-exact @haui-ju/arrow@<versión>` y el `.npmrc` queda con el registro y `${GITHUB_TOKEN}`

#### Scenario: Repetir
- **WHEN** se repite `apply --install`
- **THEN** no vuelve a escribir líneas del `.npmrc`

#### Scenario: Paquete inconsistente
- **WHEN** el manifiesto dice `@haui-ju/otro` y `packages/p/package.json` se llama `@haui-ju/p`
- **THEN** el comando falla indicando ambos nombres

#### Scenario: Peers que faltan
- **WHEN** el paquete declara `peerDependencies` `axios` y `react`, `react` es opcional o ya está en el `package.json` de la app y `axios` no
- **THEN** `plan` lista `peers: { axios: <versión del peer> }` y `apply --install` ejecuta además `pnpm add axios@<versión>`

#### Scenario: Token ya configurado
- **WHEN** `~/.npmrc` o el `.npmrc` del proyecto traen `//npm.pkg.github.com/:_authToken=<valor>`
- **THEN** `tokenSet` es `true`, `npmrc.missing` no incluye la línea `${GITHUB_TOKEN}` y ninguna salida muestra el valor

#### Scenario: Variable sin definir
- **WHEN** el `.npmrc` tiene `_authToken=${GITHUB_TOKEN}` y la variable no existe
- **THEN** `tokenSet` es `false`

### Requirement: Librerías en la app de un Turborepo
Con `workspace` en el config, `plan` y `apply` SHALL trabajar sobre la app resuelta (`--app`, o la carpeta donde se ejecuta) y fallar listando las apps si no pueden decidirla o si `--app` no existe: las dependencias que faltan SHALL leerse del `package.json` de la app y SHALL instalarse con el directorio de la app como `cwd`; los archivos de copia SHALL ir a `<app>/src/<carpeta>` (`lib`, `hooks`, `components`, `views`, `store`), o a `<app>/<carpeta>` si la app no usa `src/`, y los de `core` a `<packages.core>/src` (exige `packages.approved`; sin `packages.core` imprime `{ missing, suggestion }`); el `.npmrc`, el gestor y el candado SHALL ser los de la raíz, con el candado por app (`<app>:<lib>`).

#### Scenario: Plan desde una app
- **WHEN** se ejecuta `plan x` desde `apps/web` y `x` trae `src/lib/x/a.ts`, `src/hooks/useX.ts` y `src/core/instances/index.ts`
- **THEN** los destinos son `apps/web/src/lib/x/a.ts`, `apps/web/src/hooks/useX.ts` y `packages/core/src/instances/index.ts`, e informa `app: web`

#### Scenario: App sin src
- **WHEN** `apps/web` tiene `app/` en su raíz y no `src/`
- **THEN** los destinos son `apps/web/lib/x/a.ts` y `apps/web/hooks/useX.ts`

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
