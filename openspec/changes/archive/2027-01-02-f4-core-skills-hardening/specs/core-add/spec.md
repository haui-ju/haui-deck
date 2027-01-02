## ADDED Requirements

### Requirement: notas condicionales
Una nota de `catalog/<lib>.json` SHALL poder ser un texto o `{ "text", "unlessExists", "unlessSkill" }`; `plan` y `apply` MUST ocultar la nota cuando la ruta (relativa a la app) existe o la skill está instalada en `.claude/skills/` del proyecto, de la app o en `~/.claude/skills/`.

#### Scenario: config de i18n existente
- **WHEN** existe `src/i18n/config.ts` en la app
- **THEN** `plan i18n` no incluye la nota "Falta crear src/i18n/config.ts"

### Requirement: candado pendiente
`apply <lib> --no-install` con dependencias pendientes SHALL registrar la librería en `.haui-deck/libs.lock.json` con `"installed": false`; una instalación posterior MUST quitar esa marca.

#### Scenario: sin instalar
- **WHEN** se ejecuta `apply i18n --no-install`
- **THEN** `libs.lock.json` tiene `i18n.installed` igual a `false`

### Requirement: validación de argumentos
`add.mjs` SHALL rechazar un nombre de librería que no cumpla `^[a-z][a-z0-9-]*$` y un `--manager` que no sea `pnpm`, `yarn`, `bun` o `npm`, y MUST informar los errores como JSON `{ "ok": false, "errors": [...] }` con código 1.

#### Scenario: nombre con ruta
- **WHEN** se ejecuta `plan "api/../web"`
- **THEN** sale 1 con `errors[0]` "Nombre de librería inválido"
