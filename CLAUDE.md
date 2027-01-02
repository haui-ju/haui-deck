# CLAUDE.md

Convenciones para trabajar en **haui-deck**. IA del proyecto: Claude Code. Qué skills hay y cómo instalarlas: [`README.md`](README.md). Plan: [`docs/ROADMAP.md`](docs/ROADMAP.md). Decisiones: [`docs/SOLUTIONS.md`](docs/SOLUTIONS.md).

## Una sola fuente de verdad

Cada concepto vive en un solo lugar (tabla en `docs/SOLUTIONS.md`): estándares → `assets/rules/`; catálogo → README; plan → ROADMAP; convenciones del repo → este archivo. No se repiten en otros archivos; se enlaza.

## Código y skills

- Source siempre bajo **`suit/<suit>/<skill>/`**. `.claude/skills/` es una copia instalada: no se edita a mano. Nunca skills en la raíz.
- Tras editar source: `npx skills add ./suit/<suit> --skill <name> -a claude-code -y` (o `npx skills update`).
- Antes de mergear: **`/deck-meta-review-skill`** y `pnpm test`.
- `project/libs/` es el workspace pnpm de los paquetes `@haui-ju/*` (por capacidad, no por framework: `api`, `query`, `i18n`, `web`; los adaptadores son subrutas como `/react` y `/next`), `project/usage/` con el deck usado de verdad (`react`, `nextjs`, y `nestjs` como backend de pruebas) y `project/example`, un espacio de pruebas que git ignora. El informe del MVP1 está en `docs/playwright-mvp1.md`.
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
- **Dependencias entre piezas:** si una skill depende de otra pieza (paquete, skill o su `init`), se detiene e imprime, en orden, **solo los pasos que faltan** con el comando exacto: paquete `/deck-core-add <lib>`, skill `npx skills add haui-ju/haui-deck/suit/<suit> --skill <nombre> -a claude-code -y`, su inicio `/<skill> init …`. Guía al usuario en vez de fallar en silencio.
- **Textos fijos:** los avisos y explicaciones para el usuario los imprime el script (no se redactan cada vez) y `SKILL.md` indica mostrarlos tal cual.
- Código de plantilla (`.ts`, `.test.ts`) dentro de una skill va con sufijo `.tmpl`. El código de las librerías no: es código real en `project/libs`.
- Las librerías con código viven en el workspace `project/libs/`: cada una es un paquete `@haui-ju/<lib>` en `packages/<lib>/` (las que ya migraron: `api`, `query`, `i18n`, `web`) o archivos reales bajo `src/` que se copian (las demás); `pnpm -C project/libs check` las verifica; dentro de `project/libs`: `pnpm install` una vez, `pnpm test api` prueba una librería, `pnpm dev api` la deja en watch). Un manifiesto `catalog/<nombre>.json` por librería; las instala o mueve `/deck-core-add`; no van dentro de las skills.

## Git

No commit/push salvo pedido explícito.
