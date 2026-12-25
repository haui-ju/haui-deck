# CLAUDE.md

Convenciones para trabajar en **haui-deck**. IA del proyecto: Claude Code. Qué skills hay y cómo instalarlas: [`README.md`](README.md). Plan: [`docs/ROADMAP.md`](docs/ROADMAP.md). Decisiones: [`docs/SOLUTIONS.md`](docs/SOLUTIONS.md).

## Una sola fuente de verdad

Cada concepto vive en un solo lugar (tabla en `docs/SOLUTIONS.md`): estándares → `assets/rules/`; catálogo → README; plan → ROADMAP; convenciones del repo → este archivo. No se repiten en otros archivos; se enlaza.

## Código y skills

- Source siempre bajo **`suit/<suit>/<skill>/`**. `.claude/skills/` es una copia instalada: no se edita a mano. Nunca skills en la raíz.
- Tras editar source: `npx skills add ./suit/<suit> --skill <name> -a claude-code -y` (o `npx skills update`).
- Antes de mergear: **`/deck-meta-review-skill`** y `pnpm test`.
- Pruebas de instalación reales: `project/pruebas/` (el informe del MVP1 está en `project/pruebas/mvp1/playwright.md`).
- Todo SOLUTIONS/ROADMAP va en `docs/`.

## Plan y OpenSpec

- Se trabaja por changes de OpenSpec (`openspec/changes/`); cada change cita los IDs de `docs/ROADMAP.md` que implementa y no agrega funciones que no estén allí (primero se agregan allí). Reglas por artefacto en `openspec/config.yaml`.
- El comportamiento verificable de lo construido está en `openspec/specs/`; al cerrar un change sus deltas se sincronizan ahí.
- Las skills `openspec-*` de `.claude/skills/` las instala OpenSpec; no se editan. Si `openspec update` recrea `.agents/`, se borra.

## Autoría de skills (Claude Code)

- **Nombre: `deck-<categoría>-<nombre>`**, donde la categoría es la suit (`core`, `front`, `meta`, y las futuras `back`, `infra`, `design`, `ideate`). `name` = carpeta.
- `description` = WHAT + WHEN, en tercera persona. SKILL.md lean; rúbricas y plantillas en `references/` o `assets/`.
- Skills con slash/efectos → `disable-model-invocation: true`. Argumentos: `$ARGUMENTS` + `argument-hint`.
- Scripts propios: `${CLAUDE_SKILL_DIR}/scripts/…` (no rutas relativas al cwd). Limitar herramientas con `allowed-tools`.
- Código de plantilla (`.ts`, `.test.ts`) dentro de una skill o del catálogo de librerías (`suit/libs/`) va con sufijo `.tmpl`.
- Las librerías con código que se copia a los proyectos viven en `suit/libs/<nombre>/` (`lib.json` + `files/`) y las mueve `/deck-core-add`; no van dentro de las skills.

## Git

No commit/push salvo pedido explícito.
