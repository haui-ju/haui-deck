## Why

F4.76. Una campaña de ruptura sobre `deck-front-i18n` encontró fallos reales: `apply` escribía fuera del proyecto, los diccionarios se leían ejecutando código, `add-broadcast-channel` y el modo leían comentarios como código, `tidy` borraba diccionarios con ediciones a mano, las guías fijas de Turborepo omitían `--app`, `apply` no era atómico y `generated.ts` podía salir con identificadores repetidos o imports inyectables.

## What Changes

- `apply` acepta solo los ámbitos que el script descubre, valida toda la entrada antes de escribir y, si una escritura falla, informa lo escrito y deja el lock al día.
- Los diccionarios se leen con un lector de literales (sin ejecutar código); un diccionario que no es literal falla con archivo y línea.
- `add-broadcast-channel` y el modo (`routing`) ignoran comentarios y contenido de textos.
- `tidy` copia cada `<idioma>.locale.ts` a `.haui-deck/i18n/removed/<fecha>/` antes de borrarlo (`backedUp`).
- Las guías fijas llevan `--app <nombre>` en un Turborepo; `init` informa `app`.
- `generated.ts` con identificadores únicos e imports seguros; las carpetas no importables se rechazan.
- `init` pide instalar `@haui-ju/i18n` solo si falta, con `/deck-core-add i18n`; `check` y `status` avisan (`warnings`).
- Argumentos validados; `package.json` nulo; `check`/`status` informan el error real de las rutas; todo fallo sale como JSON con `nota`.

## Capabilities

### Modified Capabilities
- `front-i18n`

## Impact

`suit/front/deck-front-i18n` (script y `SKILL.md`), `suit/front/deck-front-rules/assets/rules/i18n.md`, `tests/front-rules/i18n.test.mjs`, `docs/ROADMAP.md` (F4.76). Fuera de alcance: `haui-config.mjs`, otras skills y la copia instalada en `.claude/skills/`.
