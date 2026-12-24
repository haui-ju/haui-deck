# haui-deck

Agent Skills por **suit**. IA: Claude Code. Runtime: `.claude/skills/`. Ver [`CLAUDE.md`](CLAUDE.md).

## Uso

```bash
npx skills add haui-ju/haui-deck/suit/core -a claude-code
npx skills add haui-ju/haui-deck/suit/front -a claude-code
# luego /deck-core-init una vez y /deck-front-rules

npx skills update
```

## Suit `core`

| Skill | Slash | Qué hace |
|-------|-------|----------|
| `deck-core-init` | `/deck-core-init` | `.haui-deck/config.json` (rutas), reglas de lectura y hooks (`DOMAIN.md` primero, refresco de índices) |

## Suit `design`

| Skill | Slash | Qué hace |
|-------|-------|----------|
| `deck-design-make-button` | `/deck-design-make-button [label]` | Botón de prueba (sin texto → `boton`) |

## Suit `front`

| Skill | Slash | Qué hace |
|-------|-------|----------|
| `deck-front-rules` | `/deck-front-rules` | Copia las reglas de código a `.claude/rules/` |
| `deck-front-tooling` | `/deck-front-tooling` | oxlint, prettier y test de arquitectura (vitest) |
| `deck-front-endpoint-doc` | `/deck-front-endpoint-doc` | OpenAPI → `docs/endpoints/<servicio>/<versión>/…md` |
| `deck-front-core-make` | `/deck-front-core-make` | `.md` de endpoint → `core/<recurso>/<versión>/<acción>.<método>/` |
| `deck-front-endpoint-index` | `/deck-front-endpoint-index` | Traza core ↔ docs ↔ vistas (`index.yml`, `pending.yml`, `find`) |
| `deck-front-domain-doc` | `/deck-front-domain-doc` | `DOMAIN.md` de una vista o recurso de core |

## Suit `meta`

| Skill | Slash | Qué hace |
|-------|-------|----------|
| `deck-meta-review-skill` | `/deck-meta-review-skill` | Auditoría hostil |

## Docs

[`docs/SOLUTIONS.md`](docs/SOLUTIONS.md) (decisiones) · [`docs/ROADMAP.md`](docs/ROADMAP.md) (plan)

