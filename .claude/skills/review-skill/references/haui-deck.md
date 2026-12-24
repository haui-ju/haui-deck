# haui-deck layout rules

Apply when the target is under this repository.

## Suits

| Kind | Path |
|------|------|
| Product skill | `suit/<suit>/<skill>/SKILL.md` (e.g. `suit/design/…`) |
| Maintainer / meta skill | `suit/meta/<skill>/SKILL.md` (e.g. `suit/meta/review-skill/`) |
| Local install (runtime) | `.claude/skills/<skill>/` via `npx skills add -a claude-code` — not source |

Never place skills at repo root. 
## Suit `design` (current)

| Skill | Job | May touch `.haui-deck` / DESIGN / PRODUCT |
|-------|-----|------------------------------------------|
| `deck-init` | Detect MD → write `.haui-deck/config.json` via `scripts/ensure-haui-deck.mjs` | Yes (create config only; never invent MD) |
| `deck-make-button` | Create button; default label `boton` | Read config only; if missing → `/deck-init` |

## Suit `meta` (current)

| Skill | Job |
|-------|-----|
| `review-skill` | Hostile audit of skills in this repo |

## Consumer project contract

- `.haui-deck/config.json`: `design` / `product`.
- Shared with Impeccable-style workflows: root `DESIGN.md`, `PRODUCT.md`.

## Install paths

```bash
npx skills add haui-ju/haui-deck/suit/design -a claude-code
npx skills add haui-ju/haui-deck/suit/meta -a claude-code
```
