# haui-deck layout rules

Apply when the target is under this repository.

## Suits

| Kind | Path |
|------|------|
| Product skill | `suit/<suit>/<skill>/SKILL.md` (e.g. `suit/design/…`) |
| Maintainer / meta skill | `suit/meta/<skill>/SKILL.md` (e.g. `suit/meta/deck-meta-review-skill/`) |
| Local install (runtime) | `.claude/skills/<skill>/` via `npx skills add -a claude-code` — not source |

Skill names are `deck-<suit>-<name>` (suit = folder under `suit/`). Never place skills at repo root. 
## Suit `core` (current)

| Skill | Job | May touch |
|-------|-----|-----------|
| `deck-core-init` | Write `.haui-deck/config.json` (`design`, `product`, `paths`), install reading rules + hooks via `scripts/` | `.haui-deck/`, `.claude/rules`, `.claude/hooks`, `.claude/settings.json` (merge, idempotent). Never invent DESIGN/PRODUCT |

## Suit `design` (current)

| Skill | Job |
|-------|-----|
| `deck-design-make-button` | Create button; default label `boton`; read config only, missing → `/deck-core-init` |

## Suit `front` (current)

| Skill | Job |
|-------|-----|
| `deck-front-rules` | Copy `assets/rules/*.md` to project `.claude/rules/` via `scripts/apply-rules.mjs` |
| `deck-front-endpoint-doc` | OpenAPI → `docs/endpoints/…md` via `scripts/make-endpoint-doc.mjs` |
| `deck-front-core-make` | Endpoint doc → `core/<resource>/<version>/<action>.<method>/` from `references/templates.md` |
| `deck-front-endpoint-index` | `index-endpoints.mjs` / `endpoint-find.mjs` read `paths.*` from config |
| `deck-front-domain-doc` | Write/refresh `DOMAIN.md` of a view or core resource |

## Suit `meta` (current)

| Skill | Job |
|-------|-----|
| `deck-meta-review-skill` | Hostile audit of skills in this repo |

## Consumer project contract

- `.haui-deck/config.json`: `design` / `product` / `paths.endpointDocs` / `paths.core`.
- Shared with Impeccable-style workflows: root `DESIGN.md`, `PRODUCT.md`.

## Install paths

```bash
npx skills add haui-ju/haui-deck/suit/core -a claude-code
npx skills add haui-ju/haui-deck/suit/front -a claude-code
npx skills add haui-ju/haui-deck/suit/meta -a claude-code
```
