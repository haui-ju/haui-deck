# CLAUDE.md

Reglas para **haui-deck**. IA del proyecto: **Claude Code** (ya no Cursor).

## Installs

- Destino runtime: **`.claude/skills/`** (copia local tras `npx skills add … -a claude-code`).
- Source siempre bajo **`suit/`**:
  - producto: `suit/<suit>/<skill>/`
  - meta/mantenedores: `suit/meta/<skill>/` (p. ej. `deck-meta-review-skill`)
- Nunca dejar skills en la raíz del repo ni editar `.claude/skills/` a mano (es copia).
- Tras editar source: `npx skills add ./suit/<suit> --skill <name> -a claude-code -y` o `npx skills update`.
- **`npx skills add` no ejecuta post-install.** Tras instalar suits → **`/deck-core-init`** una vez.
- Antes de mergear: **`/deck-meta-review-skill`**.
- SKILL.md lean; rúbricas en `references/`.

## CLI

```bash
npx skills add haui-ju/haui-deck/suit/core -a claude-code
npx skills add haui-ju/haui-deck/suit/front -a claude-code
npx skills add haui-ju/haui-deck/suit/meta -a claude-code
npx skills add haui-ju/haui-deck --skill <skill> --full-depth -a claude-code
npx skills remove <skill> …
npx skills update
```

## Contexto

- `/deck-core-init` (suit `core`) → `.haui-deck/config.json` (`design`, `product`, `paths.endpointDocs`, `paths.core`) + reglas de lectura + hooks (`.claude/hooks/haui-*.mjs` registrados en `settings.json`).
- Las skills de `front` leen `paths.*` del config (si falta → `/deck-core-init`).
- Flujo de endpoints: `/deck-front-endpoint-doc` → `/deck-front-core-make` → `/deck-front-endpoint-index`; `/deck-front-domain-doc` para `DOMAIN.md`.
- `/deck-front-rules` copia `assets/rules/*.md` a `.claude/rules/` del proyecto (manifiesto de hashes; no pisa ediciones locales).
- Pruebas de instalación: `project/example/` (`npx skills add ../../suit/front -a claude-code`).
- Plan y decisiones: `docs/SOLUTIONS.md` y `docs/ROADMAP.md` (todo SOLUTIONS/ROADMAP va en `docs/`).
- Tests en `tests/`: `pnpm test`.

## Plan y OpenSpec

- Plan: `docs/SOLUTIONS.md` (decisiones), `docs/ROADMAP.md` (única fuente del plan: MVPs, características con IDs `F{mvp}.{n}` y criterio de salida). Todo SOLUTIONS/ROADMAP va en `docs/`.
- Se trabaja por changes de OpenSpec (`openspec/changes/`); cada change cita los IDs de `docs/ROADMAP.md` que implementa y no agrega funciones que no estén allí (primero se agregan allí). Reglas por artefacto en `openspec/config.yaml`.
- Lo ya construido está en `openspec/specs/` (specs retroactivos). Al cerrar un change, sus deltas se sincronizan ahí.
- Las skills `openspec-*` de `.claude/skills/` las instala OpenSpec; no se editan. Si `openspec update` recrea `.agents/`, se borra.

## Autoría de skills (Claude Code)

- **Nombre: `deck-<categoría>-<nombre>`**, donde la categoría es la suit (`core`, `front`, `design`, `meta`, `back`, `infra`, `ideate`). Ej.: `deck-front-rules`, `deck-core-init`.
- `name` = carpeta; `description` = WHAT + WHEN, en tercera persona.
- Skills con slash/efectos → `disable-model-invocation: true`.
- Argumentos del slash: `$ARGUMENTS` + `argument-hint` en frontmatter.
- Scripts propios: `${CLAUDE_SKILL_DIR}/scripts/…` (no rutas relativas al cwd).
- Limitar herramientas con `allowed-tools` cuando la skill solo necesita unas pocas.

## Git

No commit/push salvo pedido explícito.
