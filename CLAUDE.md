# CLAUDE.md

Reglas para **haui-deck**. IA del proyecto: **Claude Code** (ya no Cursor).

## Installs

- Destino runtime: **`.claude/skills/`** (copia local tras `npx skills add … -a claude-code`).
- Source siempre bajo **`suit/`**:
  - producto: `suit/<suit>/<skill>/`
  - meta/mantenedores: `suit/meta/<skill>/` (p. ej. `review-skill`)
- Nunca dejar skills en la raíz del repo ni editar `.claude/skills/` a mano (es copia).
- Tras editar source: `npx skills add ./suit/<suit> --skill <name> -a claude-code -y` o `npx skills update`.
- **`npx skills add` no ejecuta post-install.** Tras suit `design` → **`/deck-init`** una vez.
- Antes de mergear: **`/review-skill`**.
- SKILL.md lean; rúbricas en `references/`.

## CLI

```bash
npx skills add haui-ju/haui-deck/suit/design -a claude-code
npx skills add haui-ju/haui-deck/suit/meta -a claude-code
npx skills add haui-ju/haui-deck --skill <skill> --full-depth -a claude-code
npx skills remove <skill> …
npx skills update
```

## Contexto

- `/deck-init` → `ensure-haui-deck.mjs` → `.haui-deck/config.json` (`design`, `product`).
- `/deck-make-button` solo lee config (si falta → `/deck-init`).
- Tests en `tests/`: `pnpm test`.

## Autoría de skills (Claude Code)

- `name` = carpeta; `description` = WHAT + WHEN, en tercera persona.
- Skills con slash/efectos → `disable-model-invocation: true`.
- Argumentos del slash: `$ARGUMENTS` + `argument-hint` en frontmatter.
- Scripts propios: `${CLAUDE_SKILL_DIR}/scripts/…` (no rutas relativas al cwd).
- Limitar herramientas con `allowed-tools` cuando la skill solo necesita unas pocas.

## Git

No commit/push salvo pedido explícito.
