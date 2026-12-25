## MODIFIED Requirements

### Requirement: Instalación de librería y hook
`install` SHALL escribir `lib/i18n/locales.ts` desde el config e indicar en `missingLib` los archivos de la librería (`lib/i18n/index.ts`, `hooks/useT.ts`) que faltan, con `next` apuntando a `/deck-core-add i18n`, que es quien mueve la librería, el hook y los tests de arquitectura.

#### Scenario: Archivo editado
- **WHEN** `src/lib/i18n/locales.ts` fue editado a mano
- **THEN** `install` lo regenera desde el config (es un archivo derivado)

#### Scenario: Falta la librería
- **WHEN** no existen `lib/i18n/index.ts` ni `hooks/useT.ts`
- **THEN** `missingLib` los lista y `next` indica `/deck-core-add i18n`

## REMOVED Requirements

### Requirement: Dependencias declaradas
**Reason**: las dependencias de una librería las declara su `lib.json` y las propone e instala `deck-core-add` con aprobación del usuario.
**Migration**: `lib.json` de `i18n` declara `zustand`, `react` y `react-dom`.

### Requirement: Dependencia del tooling
**Reason**: el test `i18n-literals` y `i18n-scope` los copia `deck-core-add`, y su `lib.json` declara en `needs` el archivo `tests/architecture/support.ts` de `deck-front-tooling`.
**Migration**: `plan i18n` informa `needs` y `notes` con la skill a ejecutar.
